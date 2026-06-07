export interface ParsedChannel {
  name: string;
  url: string;
  groupName: string;
  logo: string | null;
  tvgId: string | null;
}

export function parseM3U(content: string): ParsedChannel[] {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const channels: ParsedChannel[] = [];

  let currentInfo: Partial<ParsedChannel> | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("#EXTINF:")) {
      currentInfo = {
        name: "",
        groupName: "Uncategorized",
        logo: null,
        tvgId: null,
      };

      // Extract tvg-id
      const tvgIdMatch = line.match(/tvg-id="([^"]*)"/i);
      if (tvgIdMatch) currentInfo.tvgId = tvgIdMatch[1];

      // Extract logo
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      if (logoMatch) currentInfo.logo = logoMatch[1];

      // Extract group
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      if (groupMatch) currentInfo.groupName = groupMatch[1] || "Uncategorized";

      // Extract channel name (after the last comma)
      const commaIdx = line.lastIndexOf(",");
      if (commaIdx !== -1) {
        currentInfo.name = line.substring(commaIdx + 1).trim();
      }
    } else if (
      currentInfo &&
      line &&
      !line.startsWith("#") &&
      (line.startsWith("http") || line.startsWith("rtmp") || line.startsWith("rtsp"))
    ) {
      channels.push({
        name: currentInfo.name || "Unknown Channel",
        url: line,
        groupName: currentInfo.groupName || "Uncategorized",
        logo: currentInfo.logo || null,
        tvgId: currentInfo.tvgId || null,
      });
      currentInfo = null;
    }
  }

  return channels;
}
