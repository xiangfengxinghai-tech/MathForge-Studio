using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace MathForgePhoneLan
{
    internal static class Program
    {
        private static string _wwwRoot;
        private static string _lanIp;
        private static int _port;

        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".js",   "application/javascript; charset=utf-8" },
            { ".css",  "text/css; charset=utf-8" },
            { ".json", "application/json; charset=utf-8" },
            { ".webmanifest", "application/manifest+json; charset=utf-8" },
            { ".png",  "image/png" },
            { ".svg",  "image/svg+xml" },
            { ".ico",  "image/x-icon" }
        };

        private static string GetLocalLanIPv4()
        {
            try
            {
                foreach (NetworkInterface ni in NetworkInterface.GetAllNetworkInterfaces())
                {
                    if (ni.OperationalStatus != OperationalStatus.Up) continue;
                    if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback ||
                        ni.NetworkInterfaceType == NetworkInterfaceType.Tunnel) continue;
                    string desc = (ni.Description ?? "").ToLowerInvariant();
                    if (desc.Contains("virtual") || desc.Contains("vmware") || desc.Contains("vbox") || desc.Contains("hyper-v")) continue;
                    foreach (UnicastIPAddressInformation ip in ni.GetIPProperties().UnicastAddresses)
                    {
                        if (ip.Address.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(ip.Address))
                        {
                            return ip.Address.ToString();
                        }
                    }
                }
            }
            catch { }
            return "127.0.0.1";
        }

        [STAThread]
        public static void Main(string[] args)
        {
            Console.OutputEncoding = Encoding.UTF8;
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            _wwwRoot = Path.GetFullPath(Path.Combine(exeDir, "app", "src", "main", "assets", "www"));
            if (!Directory.Exists(_wwwRoot))
            {
                Console.WriteLine("未找到手机端资源目录: " + _wwwRoot);
                Console.ReadLine();
                return;
            }

            _lanIp = GetLocalLanIPv4();
            TcpListener listener = null;
            int[] candidatePorts = { 8765, 8766, 8767, 8889, 0 };
            foreach (int p in candidatePorts)
            {
                try
                {
                    listener = new TcpListener(IPAddress.Any, p);
                    listener.Start();
                    _port = ((IPEndPoint)listener.LocalEndpoint).Port;
                    break;
                }
                catch { listener = null; }
            }

            if (listener == null)
            {
                Console.WriteLine("端口绑定失败，请检查防火墙权限。");
                Console.ReadLine();
                return;
            }

            string lanUrl = "http://" + _lanIp + ":" + _port + "/";
            string localGuideUrl = "http://127.0.0.1:" + _port + "/__install__";

            Console.Title = "数绘工坊 MathForge — 安卓手机无线安装服务";
            Console.WriteLine("================================================================");
            Console.WriteLine("  数绘工坊 MathForge Studio — 安卓手机免编译无线安装助手");
            Console.WriteLine("================================================================");
            Console.WriteLine();
            Console.WriteLine("  1. 确保安卓手机与本电脑连接在同一 Wi-Fi 下");
            Console.WriteLine("  2. 用安卓手机浏览器 (Chrome / Edge / 自带浏览器) 访问:");
            Console.WriteLine();
            Console.WriteLine("       " + lanUrl);
            Console.WriteLine();
            Console.WriteLine("  3. 打开后点击浏览器右上角菜单 -> [添加到主屏幕 / 安装应用]");
            Console.WriteLine("     即可把带定制图标与启动封面的 App 装到手机桌面，断网离线可用！");
            Console.WriteLine();
            Console.WriteLine("  * 提示：如手机无法打开，请在 Windows 防火墙弹窗中点击【允许访问】。");
            Console.WriteLine("  * 保持本窗口开启直到手机添加完成，关闭本窗口即停止服务。");
            Console.WriteLine("================================================================");

            Thread serverThread = new Thread(() => AcceptLoop(listener));
            serverThread.IsBackground = true;
            serverThread.Start();

            try { Process.Start(new ProcessStartInfo(localGuideUrl) { UseShellExecute = true }); } catch { }

            while (true) Thread.Sleep(1000);
        }

        private static void AcceptLoop(TcpListener listener)
        {
            while (true)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(_ => HandleClient(client));
                }
                catch { break; }
            }
        }

        private static void HandleClient(TcpClient client)
        {
            using (client)
            {
                try
                {
                    client.ReceiveTimeout = 4000;
                    client.SendTimeout = 8000;
                    NetworkStream ns = client.GetStream();
                    byte[] buf = new byte[4096];
                    int read = ns.Read(buf, 0, buf.Length);
                    if (read <= 0) return;

                    string req = Encoding.UTF8.GetString(buf, 0, read);
                    string firstLine = req.Split(new[] { "\r\n", "\n" }, StringSplitOptions.None)[0];
                    string[] parts = firstLine.Split(' ');
                    string rawPath = parts.Length >= 2 ? parts[1] : "/";
                    int qIdx = rawPath.IndexOf('?');
                    if (qIdx >= 0) rawPath = rawPath.Substring(0, qIdx);
                    rawPath = Uri.UnescapeDataString(rawPath);

                    if (rawPath == "/__install__")
                    {
                        byte[] htmlBytes = Encoding.UTF8.GetBytes(BuildGuideHtml());
                        SendResponse(ns, "200 OK", "text/html; charset=utf-8", htmlBytes);
                        return;
                    }

                    if (string.IsNullOrEmpty(rawPath) || rawPath == "/") rawPath = "/index.html";
                    string rel = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                    string fullPath = Path.GetFullPath(Path.Combine(_wwwRoot, rel));
                    if (!fullPath.StartsWith(_wwwRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(fullPath))
                    {
                        SendResponse(ns, "404 Not Found", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("404 Not Found"));
                        return;
                    }

                    string ext = Path.GetExtension(fullPath);
                    string mime = MimeTypes.ContainsKey(ext) ? MimeTypes[ext] : "application/octet-stream";
                    SendResponse(ns, "200 OK", mime, File.ReadAllBytes(fullPath));
                }
                catch { }
            }
        }

        private static void SendResponse(NetworkStream ns, string status, string contentType, byte[] body)
        {
            string header = "HTTP/1.1 " + status + "\r\n" +
                            "Content-Type: " + contentType + "\r\n" +
                            "Content-Length: " + body.Length + "\r\n" +
                            "Cache-Control: no-cache\r\n" +
                            "Connection: close\r\n\r\n";
            byte[] hb = Encoding.ASCII.GetBytes(header);
            ns.Write(hb, 0, hb.Length);
            ns.Write(body, 0, body.Length);
            ns.Flush();
        }

        private static string BuildGuideHtml()
        {
            string lanUrl = "http://" + _lanIp + ":" + _port + "/";
            return @"<!DOCTYPE html><html lang='zh-CN'><head><meta charset='UTF-8'/><title>数绘工坊 — 手机无线安装助手</title>
<style>
body{margin:0;min-height:100vh;background:#070c18;color:#f1f5f9;font-family:'Microsoft YaHei UI','Segoe UI',sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;}
.wrap{width:960px;max-width:100%;display:grid;grid-template-columns:360px 1fr;gap:28px;align-items:center;}
.phone{width:350px;height:710px;border-radius:38px;padding:10px;background:#1e293b;box-shadow:0 24px 60px rgba(0,0,0,.6);}
.phone iframe{width:100%;height:100%;border:0;border-radius:30px;background:#070c18;}
.card{background:#111827;border:1px solid rgba(56,189,248,.35);border-radius:18px;padding:22px;}
.urlbox{margin:14px 0;padding:14px 16px;border-radius:12px;background:#0b101b;border:1px solid #38bdf8;font-family:Consolas,monospace;font-size:21px;font-weight:800;color:#7dd3fc;word-break:break-all;}
button{border:0;background:linear-gradient(135deg,#0ea5e9,#6366f1);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer;}
ol{padding-left:20px;line-height:1.85;color:#cbd5e1;font-size:14px;}
</style></head><body><div class='wrap'>
<div class='phone'><iframe src='/index.html?splash=1'></iframe></div>
<div class='card'>
<h1 style='margin:0 0 8px;font-size:22px;'>📲 把「数绘工坊」装到安卓手机桌面</h1>
<p style='margin:0;color:#94a3b8;font-size:13.5px;'>局域网服务已就绪！确保手机和电脑连在同一 Wi-Fi，在手机浏览器地址栏输入下方网址：</p>
<div class='urlbox' id='u'>" + lanUrl + @"</div>
<button onclick=""navigator.clipboard.writeText(document.getElementById('u').textContent);this.textContent='✓ 已复制局域网网址'"">📋 复制网址发到微信/手机</button>
<ol style='margin-top:16px;'>
<li>在安卓手机上用 <strong>Chrome / Edge / 手机自带浏览器</strong> 打开上方网址；</li>
<li>看到酷炫的「数绘工坊」启动封面进入应用后，点击浏览器右上角 <strong>⋮ 菜单</strong>；</li>
<li>选择 <strong>「添加到主屏幕」</strong> 或 <strong>「安装应用」</strong>；</li>
<li>回到手机桌面即可看到我们的专属图标，点击全屏启动，<strong>之后断开 Wi-Fi 也能 100% 离线使用</strong>！</li>
</ol>
<p style='font-size:12px;color:#64748b;margin-top:14px;'>注：如手机打不开，请允许 Windows 防火墙放行端口 " + _port + @"。如需传统 <code>.apk</code> 安装包，请用 Android Studio 打开本 <code>android</code> 目录点击 Build APK。</p>
</div></div></body></html>";
        }
    }
}
