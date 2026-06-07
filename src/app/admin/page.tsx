"use client";

import { useState, useEffect, useCallback } from "react";

interface Channel {
  id: number;
  name: string;
  url: string;
  groupName: string;
  logo: string | null;
  tvgId: string | null;
  sortOrder: number;
}

interface GroupInfo {
  groupName: string;
  count: number;
}

interface ChannelsResponse {
  channels: Channel[];
  groups: GroupInfo[];
}

const PASS = "PASS123";
const ADMIN_KEY = "iptv_admin_logged_in";

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");

  const [data, setData] = useState<ChannelsResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);

  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [editName, setEditName] = useState("");
  const [editGroup, setEditGroup] = useState("");
  const [editUrl, setEditUrl] = useState("");

  const [filterGroup, setFilterGroup] = useState<string>("all");

  // Settings
  const [hasBackground, setHasBackground] = useState(false);
  const [hasFont, setHasFont] = useState(false);
  const [fontName, setFontName] = useState<string>("");
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/channels");
      const json = await res.json();
      setData(json);
    } catch {
      console.error("Failed to fetch");
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      setHasBackground(json.hasBackground);
      setHasFont(json.hasFont);
      setFontName(json.fontName || "");
    } catch {
      // ignore
    }
  }, []);

  // On mount, check if admin was previously logged in
  useEffect(() => {
    const saved = localStorage.getItem(ADMIN_KEY);
    if (saved === "true") {
      setLoggedIn(true);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (loggedIn) {
      fetchChannels();
      fetchSettings();
    }
  }, [loggedIn, fetchChannels, fetchSettings]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwInput === PASS) {
      localStorage.setItem(ADMIN_KEY, "true");
      setLoggedIn(true);
      setPwError("");
    } else {
      setPwError("Wrong password");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (res.ok) {
        setUploadResult(`✅ Imported ${json.imported} channels into ${json.groups.length} groups`);
        fetchChannels();
      } else {
        setUploadResult(`❌ ${json.error}`);
      }
    } catch (err) {
      setUploadResult(`❌ Upload failed: ${err}`);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm("Delete ALL channels?")) return;
    await fetch("/api/channels", { method: "DELETE" });
    fetchChannels();
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsMsg(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "background");
    try {
      const res = await fetch("/api/settings", { method: "POST", body: formData });
      if (res.ok) {
        setSettingsMsg("✅ Background updated!");
        fetchSettings();
      } else {
        setSettingsMsg("❌ Failed to upload background");
      }
    } catch {
      setSettingsMsg("❌ Upload failed");
    }
    e.target.value = "";
  };

  const handleRemoveBackground = async () => {
    await fetch("/api/settings", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "background" }) });
    setHasBackground(false);
    setSettingsMsg("✅ Background removed");
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsMsg(null);
    const name = prompt("Enter a name for this font:", file.name.replace(/\.[^.]+$/, "")) || "CustomFont";
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "font");
    formData.append("fontName", name);
    try {
      const res = await fetch("/api/settings", { method: "POST", body: formData });
      if (res.ok) {
        setSettingsMsg("✅ Font updated!");
        fetchSettings();
      } else {
        setSettingsMsg("❌ Failed to upload font");
      }
    } catch {
      setSettingsMsg("❌ Upload failed");
    }
    e.target.value = "";
  };

  const handleRemoveFont = async () => {
    await fetch("/api/settings", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "font" }) });
    setHasFont(false);
    setFontName("");
    setSettingsMsg("✅ Font removed");
  };

  const startEdit = (ch: Channel) => {
    setEditingChannel(ch);
    setEditName(ch.name);
    setEditGroup(ch.groupName);
    setEditUrl(ch.url);
  };

  const saveEdit = async () => {
    if (!editingChannel) return;
    await fetch(`/api/channels/${editingChannel.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, groupName: editGroup, url: editUrl }),
    });
    setEditingChannel(null);
    fetchChannels();
  };

  const deleteChannel = async (id: number) => {
    if (!confirm("Delete this channel?")) return;
    await fetch(`/api/channels/${id}`, { method: "DELETE" });
    fetchChannels();
  };

  const reorderChannel = async (id: number, direction: "up" | "down") => {
    await fetch("/api/channels/reorder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, direction }),
    });
    fetchChannels();
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-spin">⚽</div>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ fontFamily: "'Oswald', sans-serif" }}>
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <span className="text-5xl">⚽</span>
            <h1 className="text-2xl font-bold text-gold mt-3 tracking-wider">WORLD CUP IPTV</h1>
            <p className="text-gray-400 text-sm mt-1">Admin Login</p>
          </div>
          <form onSubmit={handleLogin} className="bg-dark-card border border-dark-border rounded-xl p-6 space-y-4">
            {pwError && <div className="bg-red-900/30 border border-red-800 text-red-300 text-sm px-4 py-2 rounded-lg">{pwError}</div>}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Username</label>
              <input type="text" defaultValue="USER" disabled className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-2.5 text-gray-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <input type="password" value={pwInput} onChange={(e) => setPwInput(e.target.value)} className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-gold-dark" placeholder="Enter password" autoFocus required />
            </div>
            <button type="submit" className="w-full bg-gold text-dark-bg font-bold py-2.5 rounded-lg hover:bg-yellow-400 transition-colors tracking-wider">LOGIN</button>
            <a href="/" className="block text-center text-sm text-gray-400 hover:text-gold transition-colors">← Back to Player</a>
          </form>
        </div>
      </div>
    );
  }

  const filteredChannels = data?.channels.filter((ch) => filterGroup === "all" || ch.groupName === filterGroup) || [];

  // Group filtered channels by group for reorder context
  const channelsByGroup: Record<string, Channel[]> = {};
  for (const ch of filteredChannels) {
    if (!channelsByGroup[ch.groupName]) channelsByGroup[ch.groupName] = [];
    channelsByGroup[ch.groupName].push(ch);
  }
  const channelIndex = (ch: Channel): { isFirst: boolean; isLast: boolean } => {
    const group = channelsByGroup[ch.groupName];
    if (!group) return { isFirst: true, isLast: true };
    const idx = group.findIndex((c) => c.id === ch.id);
    return { isFirst: idx === 0, isLast: idx === group.length - 1 };
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: "'Oswald', sans-serif" }}>
      <header className="bg-dark-card border-b border-dark-border px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚽</span>
          <div>
            <h1 className="text-lg font-bold text-gold leading-tight tracking-wider">ADMIN PANEL</h1>
            <p className="text-xs text-gray-400">{data ? `${data.channels.length} channels • ${data.groups.length} groups` : "Loading..."}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" className="text-xs text-gray-400 hover:text-gold transition-colors border border-dark-border hover:border-gold-dark px-3 py-1.5 rounded">← Player</a>
          <button onClick={() => { localStorage.removeItem(ADMIN_KEY); setLoggedIn(false); setData(null); }} className="text-xs text-red-400 hover:text-red-300 border border-red-900 hover:border-red-600 px-3 py-1.5 rounded transition-colors">Logout</button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Upload M3U */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h2 className="text-sm font-bold text-gold mb-3 uppercase tracking-wider">📡 Upload M3U File</h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer bg-dark-surface border border-dark-border hover:border-gold-dark text-gray-300 hover:text-gold px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
              {uploading ? "⏳ Uploading..." : "📁 Choose M3U File"}
              <input type="file" accept=".m3u,.m3u8" onChange={handleUpload} disabled={uploading} className="hidden" />
            </label>
            {data && data.channels.length > 0 && (
              <button onClick={handleDeleteAll} className="text-xs text-red-400 hover:text-red-300 border border-red-900 hover:border-red-600 px-4 py-2 rounded-lg transition-colors">🗑️ Delete All Channels</button>
            )}
          </div>
          {uploadResult && (
            <div className={`mt-3 text-sm px-4 py-2 rounded-lg ${uploadResult.startsWith("✅") ? "bg-green-900/30 text-green-300 border border-green-800" : "bg-red-900/30 text-red-300 border border-red-800"}`}>
              {uploadResult}
            </div>
          )}
          <p className="text-xs text-gray-500 mt-2">Channels are automatically grouped by their M3U group-title. Uploading adds new channels to existing groups.</p>
        </div>

        {/* Background & Font Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Background */}
          <div className="bg-dark-card border border-dark-border rounded-xl p-5">
            <h2 className="text-sm font-bold text-gold mb-3 uppercase tracking-wider">🖼️ Background Image</h2>
            {hasBackground && (
              <div className="mb-3 rounded-lg overflow-hidden border border-dark-border">
                <img src="/api/settings/background" alt="Current background" className="w-full h-24 object-cover" />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <label className="cursor-pointer bg-dark-surface border border-dark-border hover:border-gold-dark text-gray-300 hover:text-gold px-4 py-2 rounded-lg text-xs font-medium transition-colors">
                📷 Upload Background
                <input type="file" accept="image/*" onChange={handleBackgroundUpload} className="hidden" />
              </label>
              {hasBackground && (
                <button onClick={handleRemoveBackground} className="text-xs text-red-400 hover:text-red-300 border border-red-900 px-3 py-2 rounded-lg transition-colors">Remove</button>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">Image will be shown behind the player with a dark overlay.</p>
          </div>

          {/* Font */}
          <div className="bg-dark-card border border-dark-border rounded-xl p-5">
            <h2 className="text-sm font-bold text-gold mb-3 uppercase tracking-wider">🔤 Custom Font</h2>
            <div className="mb-3">
              {hasFont ? (
                <p className="text-sm text-green-400">✅ Custom font active: <strong>{fontName || "Custom Font"}</strong></p>
              ) : (
                <p className="text-sm text-gray-400">Using default: <strong>Oswald</strong></p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="cursor-pointer bg-dark-surface border border-dark-border hover:border-gold-dark text-gray-300 hover:text-gold px-4 py-2 rounded-lg text-xs font-medium transition-colors">
                📝 Upload Font (.ttf, .otf, .woff, .woff2)
                <input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={handleFontUpload} className="hidden" />
              </label>
              {hasFont && (
                <button onClick={handleRemoveFont} className="text-xs text-red-400 hover:text-red-300 border border-red-900 px-3 py-2 rounded-lg transition-colors">Remove</button>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">Upload a custom font file to replace the default Oswald font throughout the app.</p>
          </div>
        </div>

        {settingsMsg && (
          <div className={`text-sm px-4 py-2 rounded-lg ${settingsMsg.startsWith("✅") ? "bg-green-900/30 text-green-300 border border-green-800" : "bg-red-900/30 text-red-300 border border-red-800"}`}>
            {settingsMsg}
          </div>
        )}

        {/* Channel Management */}
        {data && data.channels.length > 0 && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold text-gold uppercase tracking-wider">📺 Manage Channels ({filteredChannels.length})</h2>
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="bg-dark-surface border border-dark-border text-sm text-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:border-gold-dark"
              >
                <option value="all">All Groups</option>
                {data.groups.map((g) => (
                  <option key={g.groupName} value={g.groupName}>{g.groupName} ({g.count})</option>
                ))}
              </select>
            </div>

            {editingChannel && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                <div className="bg-dark-card border border-dark-border rounded-xl p-6 w-full max-w-md animate-fade-in">
                  <h3 className="text-lg font-bold text-gold mb-4">Edit Channel</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Name</label>
                      <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-gold-dark" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Group</label>
                      <input type="text" value={editGroup} onChange={(e) => setEditGroup(e.target.value)} className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-gold-dark" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Stream URL</label>
                      <input type="text" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-gold-dark" />
                    </div>
                  </div>
                  <div className="flex gap-2 mt-5">
                    <button onClick={saveEdit} className="flex-1 bg-gold text-dark-bg font-bold py-2 rounded-lg hover:bg-yellow-400 transition-colors text-sm">Save</button>
                    <button onClick={() => setEditingChannel(null)} className="flex-1 bg-dark-surface border border-dark-border text-gray-300 py-2 rounded-lg hover:text-white transition-colors text-sm">Cancel</button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dark-border">
                    <th className="text-left py-2 px-2 text-gray-500 font-medium w-20">Order</th>
                    <th className="text-left py-2 px-3 text-gray-500 font-medium">Channel</th>
                    <th className="text-left py-2 px-3 text-gray-500 font-medium">Group</th>
                    <th className="text-left py-2 px-3 text-gray-500 font-medium hidden md:table-cell">URL</th>
                    <th className="text-right py-2 px-3 text-gray-500 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredChannels.map((ch) => {
                    const { isFirst, isLast } = channelIndex(ch);
                    return (
                      <tr key={ch.id} className="border-b border-dark-border/50 hover:bg-dark-surface/50">
                        <td className="py-2 px-2">
                          <div className="flex gap-1">
                            <button
                              onClick={() => reorderChannel(ch.id, "up")}
                              disabled={isFirst}
                              className={`px-2 py-1 rounded text-xs ${isFirst ? "text-gray-600 cursor-not-allowed" : "text-gray-400 hover:text-gold hover:bg-dark-surface"}`}
                              title="Move up"
                            >
                              ▲
                            </button>
                            <button
                              onClick={() => reorderChannel(ch.id, "down")}
                              disabled={isLast}
                              className={`px-2 py-1 rounded text-xs ${isLast ? "text-gray-600 cursor-not-allowed" : "text-gray-400 hover:text-gold hover:bg-dark-surface"}`}
                              title="Move down"
                            >
                              ▼
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-dark-surface flex items-center justify-center shrink-0 overflow-hidden">
                              {ch.logo ? (
                                <img src={ch.logo} alt="" className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                              ) : (
                                <span className="text-sm">📺</span>
                              )}
                            </div>
                            <span className="font-medium text-white truncate max-w-[200px]">{ch.name}</span>
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <span className="text-xs bg-dark-surface text-gray-400 px-2 py-1 rounded">{ch.groupName}</span>
                        </td>
                        <td className="py-2 px-3 hidden md:table-cell">
                          <span className="text-gray-500 text-xs truncate block max-w-[200px]">{ch.url}</span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => startEdit(ch)} className="text-xs text-blue-400 hover:text-blue-300 px-2 py-1 rounded hover:bg-dark-surface transition-colors">✏️</button>
                            <button onClick={() => deleteChannel(ch.id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-dark-surface transition-colors">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && data.channels.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <div className="text-5xl mb-4">📁</div>
            <p className="text-lg font-medium">No channels uploaded yet</p>
            <p className="text-sm mt-1">Upload an M3U file above to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
