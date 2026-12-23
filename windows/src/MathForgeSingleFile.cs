using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;

namespace MathForgeSingleFile
{
    internal static class Program
    {
        private static readonly Dictionary<string, byte[]> Resources = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);
        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".js",   "application/javascript; charset=utf-8" },
            { ".css",  "text/css; charset=utf-8" },
            { ".png",  "image/png" },
            { ".svg",  "image/svg+xml" },
            { ".json", "application/json; charset=utf-8" }
        };

        private static DateTime _lastActivity = DateTime.UtcNow;

        private static void LoadEmbeddedResources()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            foreach (string name in asm.GetManifestResourceNames())
            {
                using (Stream s = asm.GetManifestResourceStream(name))
                {
                    if (s == null) continue;
                    using (MemoryStream ms = new MemoryStream())
                    {
                        s.CopyTo(ms);
                        Resources[name] = ms.ToArray();
                    }
                }
            }
        }

        [STAThread]
        public static void Main(string[] args)
        {
            LoadEmbeddedResources();

            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            string baseUrl = "http://127.0.0.1:" + port + "/index.html";

            Thread serverThread = new Thread(() => ServeLoop(listener));
            serverThread.IsBackground = true;
            serverThread.Start();

            Process browserProc = LaunchAppWindow(baseUrl);
            if (browserProc != null)
            {
                try { browserProc.WaitForExit(); } catch { }
            }
            else
            {
                Thread.Sleep(5000);
                while ((DateTime.UtcNow - _lastActivity).TotalSeconds < 240)
                {
                    Thread.Sleep(2000);
                }
            }
            try { listener.Stop(); } catch { }
        }

        private static Process LaunchAppWindow(string url)
        {
            string[] candidates = {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
            };
            string profileDir = Path.Combine(Path.GetTempPath(), "MathForgeStudio_SingleExeProfile");
            foreach (string exe in candidates)
            {
                if (File.Exists(exe))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = exe,
                            Arguments = string.Format("--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1380,860", url, profileDir),
                            UseShellExecute = false
                        };
                        return Process.Start(psi);
                    }
                    catch { }
                }
            }
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch { }
            return null;
        }

        private static void ServeLoop(TcpListener listener)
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
                    _lastActivity = DateTime.UtcNow;
                    client.ReceiveTimeout = 4000;
                    client.SendTimeout = 8000;
                    NetworkStream ns = client.GetStream();
                    byte[] buf = new byte[4096];
                    int read = ns.Read(buf, 0, buf.Length);
                    if (read <= 0) return;

                    string req = Encoding.UTF8.GetString(buf, 0, read);
                    string firstLine = req.Split(new[] { "\r\n", "\n" }, StringSplitOptions.None)[0];
                    string[] parts = firstLine.Split(' ');
                    string rawPath = parts.Length >= 2 ? parts[1] : "/index.html";
                    int qIdx = rawPath.IndexOf('?');
                    if (qIdx >= 0) rawPath = rawPath.Substring(0, qIdx);
                    rawPath = Uri.UnescapeDataString(rawPath).TrimStart('/');
                    if (string.IsNullOrEmpty(rawPath)) rawPath = "index.html";

                    byte[] body;
                    if (!Resources.TryGetValue(rawPath, out body))
                    {
                        SendResponse(ns, "404 Not Found", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Not Found: " + rawPath));
                        return;
                    }
                    string ext = Path.GetExtension(rawPath);
                    string mime = MimeTypes.ContainsKey(ext) ? MimeTypes[ext] : "application/octet-stream";
                    SendResponse(ns, "200 OK", mime, body);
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
    }
}
