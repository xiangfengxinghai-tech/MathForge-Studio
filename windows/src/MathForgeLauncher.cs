using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace MathForgeDesktop
{
    internal static class Program
    {
        private static volatile bool _running = true;

        [STAThread]
        private static void Main()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string appDir = Path.Combine(exeDir, "app");
            if (!Directory.Exists(appDir))
            {
                appDir = Path.GetFullPath(Path.Combine(exeDir, "..", "app"));
            }
            string indexPath = Path.Combine(appDir, "index.html");
            if (!File.Exists(indexPath))
            {
                MessageBox.Show(
                    "未找到应用目录 app\\index.html，请确认文件完整。\n路径: " + indexPath,
                    "数绘工坊 MathForge",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
                return;
            }

            // Start a zero-ACL loopback TCP static file server (works for non-admin users too)
            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;

            Thread serverThread = new Thread(() => ServeLoop(listener, appDir))
            {
                IsBackground = true
            };
            serverThread.Start();

            string url = "http://127.0.0.1:" + port + "/index.html";
            string browserExe = FindAppBrowser();

            if (!string.IsNullOrEmpty(browserExe))
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "MathForgeDesktopProfile");
                try { Directory.CreateDirectory(profileDir); } catch { }

                var psi = new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format(
                        "--app=\"{0}\" --window-size=1440,920 --user-data-dir=\"{1}\" --no-first-run --disable-features=msEdgeSidebarV2",
                        url, profileDir),
                    UseShellExecute = false
                };

                using (Process proc = Process.Start(psi))
                {
                    if (proc != null)
                    {
                        proc.WaitForExit();
                    }
                }
            }
            else
            {
                // Fallback: open file directly in default browser
                Process.Start(new ProcessStartInfo(indexPath) { UseShellExecute = true });
                Thread.Sleep(2000);
            }

            _running = false;
            try { listener.Stop(); } catch { }
        }

        private static string FindAppBrowser()
        {
            string[] candidates =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
            };
            foreach (string path in candidates)
            {
                if (File.Exists(path)) return path;
            }
            return null;
        }

        private static void ServeLoop(TcpListener listener, string rootDir)
        {
            string fullRoot = Path.GetFullPath(rootDir);
            while (_running)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(_ => HandleClient(client, fullRoot));
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private static void HandleClient(TcpClient client, string fullRoot)
        {
            using (client)
            using (NetworkStream stream = client.GetStream())
            {
                client.ReceiveTimeout = 3000;
                byte[] buf = new byte[4096];
                int read;
                try { read = stream.Read(buf, 0, buf.Length); }
                catch { return; }
                if (read <= 0) return;

                string req = Encoding.ASCII.GetString(buf, 0, read);
                string[] firstLine = req.Split(new[] { "\r\n" }, StringSplitOptions.None)[0].Split(' ');
                if (firstLine.Length < 2) return;

                string rawPath = Uri.UnescapeDataString(firstLine[1].Split('?')[0]).TrimStart('/');
                if (string.IsNullOrEmpty(rawPath)) rawPath = "index.html";

                string filePath = Path.GetFullPath(Path.Combine(fullRoot, rawPath.Replace('/', Path.DirectorySeparatorChar)));
                if (!filePath.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(filePath))
                {
                    byte[] nf = Encoding.UTF8.GetBytes("HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found");
                    stream.Write(nf, 0, nf.Length);
                    return;
                }

                byte[] body = File.ReadAllBytes(filePath);
                string mime = GetMime(Path.GetExtension(filePath));
                string header = string.Format(
                    "HTTP/1.1 200 OK\r\nContent-Type: {0}\r\nContent-Length: {1}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
                    mime, body.Length);
                byte[] headerBytes = Encoding.ASCII.GetBytes(header);
                stream.Write(headerBytes, 0, headerBytes.Length);
                stream.Write(body, 0, body.Length);
            }
        }

        private static string GetMime(string ext)
        {
            switch ((ext ?? "").ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".js": return "application/javascript; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".ico": return "image/x-icon";
                default: return "application/octet-stream";
            }
        }
    }
}
