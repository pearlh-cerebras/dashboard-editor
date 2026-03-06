"use client";

import { useState, useEffect } from "react";

interface Dashboard {
  id: string;
  name: string;
  description: string;
}

interface FileEntry {
  path: string;
  content: string;
}

interface EditResult {
  success: boolean;
  prUrl: string;
  branch: string;
  filesChanged: string[];
}

export default function Home() {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [activeFile, setActiveFile] = useState<string>("");
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [result, setResult] = useState<EditResult | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<{ instruction: string; prUrl: string }[]>([]);

  useEffect(() => {
    fetch("/api/dashboards")
      .then((r) => r.json())
      .then(setDashboards);
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoadingFiles(true);
    setFiles([]);
    setActiveFile("");
    setResult(null);
    setError("");
    fetch(`/api/files?dashboard=${selected}`)
      .then((r) => r.json())
      .then((data) => {
        setFiles(data.files || []);
        if (data.files?.length > 0) setActiveFile(data.files[0].path);
      })
      .finally(() => setLoadingFiles(false));
  }, [selected]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!instruction.trim() || !selected) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const res = await fetch("/api/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dashboardId: selected, instruction }),
      });
      const data = await res.json();

      if (data.success) {
        setResult(data);
        setHistory((h) => [{ instruction, prUrl: data.prUrl }, ...h]);
        setInstruction("");
        // Refresh files
        const filesRes = await fetch(`/api/files?dashboard=${selected}`);
        const filesData = await filesRes.json();
        setFiles(filesData.files || []);
      } else {
        setError(data.error || "Something went wrong");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  const activeFileContent = files.find((f) => f.path === activeFile)?.content || "";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center font-bold text-gray-950">
            D
          </div>
          <h1 className="text-xl font-semibold">Dashboard Editor</h1>
        </div>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <option value="">Select a dashboard...</option>
          {dashboards.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </header>

      {!selected ? (
        /* Landing */
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/20 flex items-center justify-center mx-auto mb-6">
              <div className="w-8 h-8 rounded-lg bg-orange-500" />
            </div>
            <h2 className="text-2xl font-semibold mb-3">Welcome</h2>
            <p className="text-gray-400 mb-6">
              Select a dashboard from the dropdown above to start editing with natural language.
              Changes are committed to a new branch and a PR is opened automatically.
            </p>
            <div className="grid grid-cols-3 gap-3 text-sm text-gray-500">
              <div className="bg-gray-900 rounded-lg p-3">
                <div className="text-orange-400 font-medium mb-1">1. Select</div>
                Pick a dashboard
              </div>
              <div className="bg-gray-900 rounded-lg p-3">
                <div className="text-orange-400 font-medium mb-1">2. Describe</div>
                What to change
              </div>
              <div className="bg-gray-900 rounded-lg p-3">
                <div className="text-orange-400 font-medium mb-1">3. Review</div>
                PR created for you
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Editor */
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar - file list */}
          <div className="w-56 border-r border-gray-800 overflow-y-auto p-3 shrink-0">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
              Files
            </div>
            {loadingFiles ? (
              <div className="text-sm text-gray-500 animate-pulse">Loading...</div>
            ) : files.length === 0 ? (
              <div className="text-sm text-gray-500">No files found</div>
            ) : (
              files.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setActiveFile(f.path)}
                  className={`w-full text-left text-sm px-2 py-1.5 rounded-md truncate block ${
                    activeFile === f.path
                      ? "bg-orange-500/20 text-orange-300"
                      : "text-gray-400 hover:bg-gray-800"
                  }`}
                >
                  {f.path}
                </button>
              ))
            )}

            {/* History */}
            {history.length > 0 && (
              <>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mt-6 mb-2">
                  Recent Edits
                </div>
                {history.map((h, i) => (
                  <a
                    key={i}
                    href={h.prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm text-gray-400 hover:text-orange-300 px-2 py-1.5 truncate"
                  >
                    {h.instruction}
                  </a>
                ))}
              </>
            )}
          </div>

          {/* Main content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* File viewer */}
            <div className="flex-1 overflow-auto p-4">
              {activeFile ? (
                <div>
                  <div className="text-sm text-gray-500 mb-2 font-mono">{activeFile}</div>
                  <pre className="bg-gray-900 rounded-lg p-4 text-sm font-mono overflow-x-auto text-gray-300 whitespace-pre-wrap">
                    {activeFileContent}
                  </pre>
                </div>
              ) : (
                <div className="text-gray-500 text-sm">Select a file to view its contents</div>
              )}
            </div>

            {/* Result banner */}
            {result && (
              <div className="mx-4 mb-2 bg-green-900/30 border border-green-800 rounded-lg p-3 text-sm">
                <span className="text-green-300">PR created!</span>{" "}
                <a
                  href={result.prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-orange-400 underline"
                >
                  {result.prUrl}
                </a>
                <div className="text-gray-400 mt-1">
                  Changed: {result.filesChanged.join(", ")}
                </div>
              </div>
            )}

            {error && (
              <div className="mx-4 mb-2 bg-red-900/30 border border-red-800 rounded-lg p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-4 border-t border-gray-800">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder='Describe your changes... e.g. "Add a revenue chart with an orange theme"'
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !instruction.trim()}
                  className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:hover:bg-orange-500 text-white font-medium rounded-lg px-6 py-3 text-sm transition-colors"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Working...
                    </span>
                  ) : (
                    "Submit"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
