using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("CacheSpark")]
[assembly: System.Reflection.AssemblyProduct("CacheSpark")]
[assembly: System.Reflection.AssemblyCompany("MonChawin")]
[assembly: System.Reflection.AssemblyCopyright("Copyright (c) 2026 MonChawin and CacheSpark contributors")]
[assembly: System.Reflection.AssemblyVersion("3.0.0.0")]

static class Desktop {
 [STAThread] static void Main(string[] args) {
   Application.EnableVisualStyles();
   Application.SetCompatibleTextRenderingDefault(false);
   var appDir = AppDomain.CurrentDomain.BaseDirectory;
   var view = new WebView2 { Dock = DockStyle.Fill };
   view.CreationProperties = new CoreWebView2CreationProperties {
     UserDataFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CacheSpark","webview")
   };
   var form = new Form { Text = "CacheSpark V3", Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath), Width = 1500, Height = 930, StartPosition = FormStartPosition.CenterScreen,
     BackColor = System.Drawing.Color.FromArgb(5,14,28), MinimumSize = new System.Drawing.Size(850,630) };
   view.DefaultBackgroundColor = form.BackColor;
   form.Controls.Add(view);
   form.Shown += async delegate {
     try {
       var p = new ProcessStartInfo(Path.Combine(appDir,"node.exe"),"launch.mjs --background");
       p.WorkingDirectory=appDir; p.UseShellExecute=false; p.CreateNoWindow=true;
       p.EnvironmentVariables["CACHESPARK_PORT"]="8766";
       using (var child = Process.Start(p)) {
         await System.Threading.Tasks.Task.Run(() => child.WaitForExit());
         if (child.ExitCode != 0) throw new Exception("CacheSpark service failed. Check local port 8766.");
       }
       await view.EnsureCoreWebView2Async(null);
       view.CoreWebView2.Settings.AreHostObjectsAllowed=false;
       view.CoreWebView2.Settings.IsWebMessageEnabled=false;
       view.CoreWebView2.NewWindowRequested+=(s,e)=>{e.Handled=true;};
       const string origin = "http://127.0.0.1:8766/";
       view.CoreWebView2.NavigationStarting+=(s,e)=>{
         if (!e.Uri.StartsWith(origin,StringComparison.Ordinal)) e.Cancel=true;
       };
       view.Source=new Uri(origin + (Array.IndexOf(args,"--brains")>=0 ? "?brains=1" : ""));
     } catch(Exception ex) { MessageBox.Show(ex.Message,form.Text); form.Close(); }
   };
   Application.Run(form);
 }
}
