// Single-file Windows launcher. Web app data remains in Google Sheets/Drive.
// The bundled guide and PowerShell launcher are extracted only for each run.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

internal static class SantanLauncher
{
    private const string Title = "SANTAN KELAPA";
    private static readonly string[,] Files = {
        {"launcher.ps1", "Windows\\launcher.ps1"},
        {"Code.gs", "Code.gs"}, {"setup.gs", "setup.gs"},
        {"index.html", "index.html"}, {"appsscript.json", "appsscript.json"}
    };

    [STAThread]
    private static int Main(string[] args)
    {
        bool windowTest = args.Length == 1 && args[0] == "--selftest-window";
        bool test = windowTest || (args.Length == 1 && args[0] == "--selftest");
        try
        {
            if (test)
            {
                if (!ShouldCloseLauncher(10) || ShouldCloseLauncher(0) || ShouldCloseLauncher(1)) return 1;
                if (windowTest) return RunLauncher("-SelfTestProfileWindow", true);
                return RunLauncher("-SelfTest", true);
            }
            if (args.Length != 0) throw new ArgumentException("Argumen tidak dikenal.");
            // The PowerShell profile picker is the only launcher window.
            // Cancellation exits; retry and settings stay within the picker flow.
            int result = RunLauncher("-ChooseProfile", false);
            return ShouldCloseLauncher(result) ? 0 : result;
        }
        catch (Exception ex)
        {
            if (test) { Console.Error.WriteLine(ex.Message); return 1; }
            MessageBox.Show("SANTAN KELAPA tidak dapat dimulai: " + ex.Message, Title,
                MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    // A successful Chrome dispatch is reported specially to EXE callers.
    private static bool ShouldCloseLauncher(int exitCode) { return exitCode == 10; }

    private static int RunLauncher(string mode, bool test)
    {
        // A fresh unpredictable directory avoids using stale files left by an
        // earlier version. It is removed after the child exits; no passwords stored.
        string parent = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SIPEG-KELAPA", "runtime");
        string root = Path.Combine(parent, Guid.NewGuid().ToString("N"));
        try
        {
            Directory.CreateDirectory(root);
            Assembly assembly = Assembly.GetExecutingAssembly();
            for (int i = 0; i < Files.GetLength(0); i++)
            {
                string destination = Path.Combine(root, Files[i, 1]);
                Directory.CreateDirectory(Path.GetDirectoryName(destination));
                using (Stream input = assembly.GetManifestResourceStream(Files[i, 0]))
                {
                    if (input == null) throw new InvalidOperationException("Berkas bawaan tidak ditemukan: " + Files[i, 0]);
                    using (FileStream output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                    {
                        // Windows PowerShell 5.1 reads UTF-8 correctly with a BOM.
                        if (Files[i, 0] == "launcher.ps1") { byte[] bom = new UTF8Encoding(true).GetPreamble(); output.Write(bom, 0, bom.Length); }
                        input.CopyTo(output);
                    }
                }
            }
            string shell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell\\v1.0\\powershell.exe");
            if (!File.Exists(shell)) throw new FileNotFoundException("Windows PowerShell tidak ditemukan.");
            ProcessStartInfo info = new ProcessStartInfo();
            info.FileName = shell;
            info.Arguments = "-NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File \"" + Path.Combine(root, "Windows\\launcher.ps1") + "\" " + mode + (test ? "" : " -ReportLaunch");
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            info.EnvironmentVariables["SANTAN_EXE_PATH"] = Application.ExecutablePath;
            using (Process process = Process.Start(info))
            {
                if (process == null) throw new InvalidOperationException("Windows PowerShell gagal dimulai.");
                process.WaitForExit();
                if (process.ExitCode != 0 && !test && !ShouldCloseLauncher(process.ExitCode)) throw new InvalidOperationException("Peluncur berhenti dengan kode " + process.ExitCode + ".");
                return process.ExitCode;
            }
        }
        finally
        {
            try { if (Directory.Exists(root)) Directory.Delete(root, true); } catch { /* Do not erase user data. */ }
        }
    }
}
