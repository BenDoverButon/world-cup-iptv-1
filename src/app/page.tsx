"use client";

import { useState, useEffect, useCallback } from "react";

interface Channel {
  id: number;
  name: string;
  url: string;
  groupName: string;
  logo: string | null;
  tvgId: string | null;
}

interface GroupInfo {
  groupName: string;
  count: number;
}

interface ChannelsResponse {
  channels: Channel[];
  groups: GroupInfo[];
}

export default function HomePage() {
  const [data, setData] = useState<ChannelsResponse | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [hasBackground, setHasBackground] = useState(false);
  const [fontFamily, setFontFamily] = useState<string | null>(null);

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/channels");
      const json = await res.json();
      setData(json);
      if (json.groups.length > 0 && !selectedGroup) {
        setSelectedGroup(json.groups[0].groupName);
      }
    } catch {
      console.error("Failed to fetch channels");
    } finally {
      setLoading(false);
    }
  }, [selectedGroup]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      setHasBackground(json.hasBackground);

      if (json.hasFont && json.fontName) {
        // Inject @font-face for custom font
        const formatMap: Record<string, string> = {
          woff2: "woff2",
          woff: "woff",
          ttf: "truetype",
          otf: "opentype",
        };
        // We don't know the ext here, so use a generic approach
        const fontFace = `
          @font-face {
            font-family: '${json.fontName}';
            src: url('/api/settings/font') format('woff2'),
                 url('/api/settings/font') format('woff'),
                 url('/api/settings/font') format('truetype'),
                 url('/api/settings/font') format('opentype');
            font-weight: normal;
            font-style: normal;
            font-display: swap;
          }
        `;
        const styleEl = document.createElement("style");
        styleEl.textContent = fontFace;
        document.head.appendChild(styleEl);
        setFontFamily(json.fontName);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSettings();
    fetchChannels();
  }, [fetchSettings, fetchChannels]);

  const filteredChannels = data?.channels.filter((ch) => {
    const inGroup = !selectedGroup || ch.groupName === selectedGroup;
    const matchesSearch =
      !searchQuery ||
      ch.name.toLowerCase().includes(searchQuery.toLowerCase());
    return inGroup && matchesSearch;
  });

  const openInVLC = (channel: Channel) => {
    window.open(`vlc://${channel.url}`, "_blank");
  };

  const copyUrl = async (channel: Channel) => {
    try {
      await navigator.clipboard.writeText(channel.url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = channel.url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(channel.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const activeFont = fontFamily ? `'${fontFamily}', 'Oswald', sans-serif` : "'Oswald', sans-serif";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ fontFamily: activeFont }}>
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">⚽</div>
          <p className="text-gold text-lg">Loading channels...</p>
        </div>
      </div>
    );
  }

  const noChannels = !data || data.channels.length === 0;

  return (
    <div className="min-h-screen flex flex-col relative" style={{ fontFamily: activeFont }}>
      {/* Background Image */}
      {hasBackground && (
        <>
          <div
            className="fixed inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/api/settings/background')" }}
          />
          <div className="fixed inset-0 bg-black/70" />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="bg-dark-card/90 border-b border-dark-border px-4 py-3 flex items-center justify-between shrink-0 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⚽</span>
            <div>
              <h1 className="text-xl font-bold text-gold leading-tight tracking-wide">
                WORLD CUP IPTV
              </h1>
              <p className="text-xs text-gray-400 tracking-wider">
                {data
                  ? `${data.channels.length} CHANNELS • ${data.groups.length} GROUPS`
                  : "NO CHANNELS"}
              </p>
            </div>
          </div>
          <a
            href="/admin"
            className="text-xs text-gray-400 hover:text-gold transition-colors border border-dark-border hover:border-gold-dark px-3 py-1.5 rounded tracking-wider"
          >
            ⚙️ ADMIN
          </a>
        </header>

        {noChannels ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center p-8">
              <div className="text-7xl mb-6">📺</div>
              <h2 className="text-2xl font-bold text-white mb-2 tracking-wide">
                NO CHANNELS YET
              </h2>
              <p className="text-gray-400 mb-6 max-w-md">
                Upload an M3U file in the admin panel to get started.
              </p>
              <a
                href="/admin"
                className="inline-block bg-gold text-dark-bg font-bold px-6 py-3 rounded-lg hover:bg-yellow-400 transition-colors tracking-wider"
              >
                GO TO ADMIN →
              </a>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">
            {/* Groups Sidebar */}
            <aside className="w-64 bg-dark-card/90 border-r border-dark-border flex flex-col shrink-0 backdrop-blur-sm">
              <div className="p-3 border-b border-dark-border">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                    🔍
                  </span>
                  <input
                    type="text"
                    placeholder="Search channels..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-dark-surface border border-dark-border rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold-dark"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {searchQuery ? (
                  <div className="p-3">
                    <div className="text-xs text-gray-500 uppercase tracking-wider mb-2 px-2">
                      Search Results
                    </div>
                    <div className="text-sm text-gray-300 px-2">
                      {filteredChannels?.length || 0} channels found
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {data.groups.map((group) => (
                      <button
                        key={group.groupName}
                        onClick={() => setSelectedGroup(group.groupName)}
                        className={`group-item w-full text-left px-4 py-2.5 border-l-3 border-transparent flex items-center justify-between ${
                          selectedGroup === group.groupName ? "active" : ""
                        }`}
                      >
                        <span className="text-sm truncate pr-2 tracking-wide">
                          {group.groupName.toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500 bg-dark-surface px-2 py-0.5 rounded-full shrink-0">
                          {group.count}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            {/* Channels Area */}
            <main className="flex-1 overflow-y-auto p-4">
              {selectedGroup && !searchQuery && (
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-gold tracking-wider">
                    {selectedGroup.toUpperCase()}
                  </h2>
                  <p className="text-sm text-gray-400 tracking-wide">
                    {filteredChannels?.length} channels — Click to play in VLC
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredChannels?.map((channel) => (
                  <div
                    key={channel.id}
                    className="channel-card bg-dark-card/90 border border-dark-border rounded-xl p-4 flex items-start gap-3 animate-fade-in backdrop-blur-sm"
                  >
                    <div className="w-12 h-12 rounded-lg bg-dark-surface flex items-center justify-center shrink-0 overflow-hidden">
                      {channel.logo ? (
                        <img
                          src={channel.logo}
                          alt={channel.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none";
                            (e.target as HTMLImageElement).parentElement!.innerHTML = "<span class='text-2xl'>📺</span>";
                          }}
                        />
                      ) : (
                        <span className="text-2xl">📺</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate tracking-wide">
                        {channel.name.toUpperCase()}
                      </h3>
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        {channel.groupName}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => openInVLC(channel)}
                          className="play-btn flex items-center gap-1 text-xs bg-dark-surface border border-dark-border text-gold px-3 py-1.5 rounded-lg font-medium tracking-wider"
                        >
                          ▶ PLAY
                        </button>
                        <button
                          onClick={() => copyUrl(channel)}
                          className="flex items-center gap-1 text-xs bg-dark-surface border border-dark-border text-gray-400 hover:text-white px-2 py-1.5 rounded-lg transition-colors"
                          title="Copy stream URL"
                        >
                          {copiedId === channel.id ? "✓" : "📋"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredChannels?.length === 0 && (
                <div className="text-center py-20 text-gray-500">
                  <div className="text-4xl mb-3">🔍</div>
                  <p>No channels found</p>
                </div>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
