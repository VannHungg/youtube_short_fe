import { useState } from "react";
import {
  Container,
  TextField,
  Button,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Link,
  Box,
  IconButton,
  Tooltip,
  LinearProgress
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

function App() {
  const [channel, setChannel] = useState("");
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const recommendVideo = async () => {
    if (!channel.trim()) {
      setError("Vui lòng nhập tên kênh YouTube");
      return;
    }

    setLoading(true);
    setError("");
    setVideo(null);

    try {
      const res = await fetch("http://localhost:8080/api/youtube/suggestion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName: channel.trim() }),
      });

      if (!res.ok) throw new Error("API lỗi");

      const data = await res.json();
      setVideo(data);
    } catch {
      setError("Error in backend");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopyMessage("Copied!");
    setTimeout(() => setCopyMessage(""), 2000);
  };

  // --- Download Thumbnail (bình thường) ---
  const downloadThumbnail = async (fileUrl) => {
    try {
      const res = await fetch("http://localhost:8080/api/youtube/download-thumbnail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: fileUrl }),
      });

      const contentDisposition = res.headers.get("Content-Disposition");
      let filename = "thumbnail.jpg"; // fallback
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="(.+)"/);
        if (match && match[1]) filename = match[1];
      }

      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = filename ;
      link.click();
    } catch {
      alert("Download thumbnail failed");
    }
  };

  // --- Download Video HD với progress ---
  const downloadVideo = async (fileUrl) => {
    try {
      setDownloading(true);
      setDownloadProgress(0);

      const res = await fetch("http://localhost:8080/api/youtube/download-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: fileUrl }),
      });

      if (!res.ok) throw new Error("Download failed");

        // --- Lấy tên file từ header Content-Disposition ---
        const contentDisposition = res.headers.get("Content-Disposition");
        let filename = "video_hd.mp4"; // default
        if (contentDisposition) {
            const match = contentDisposition.match(/filename="(.+)"/);
            if (match && match[1]) {
                filename = match[1];
            }
        }

      const reader = res.body.getReader();
      const contentLength = +res.headers.get("Content-Length") || 0;
      let receivedLength = 0;
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        receivedLength += value.length;
        if (contentLength) {
          setDownloadProgress(Math.floor((receivedLength / contentLength) * 100));
        }
      }

      // Merge chunks
      const blob = new Blob(chunks, { type: "video/mp4" });
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = filename;
      link.click();

    } catch (e) {
      console.error(e);
      alert("Download video failed");
    } finally {
      setDownloading(false);
      setDownloadProgress(0);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Card elevation={4}>
        <CardContent>
          <Typography variant="h5" align="center" gutterBottom>
            🎬 YouTube Shorts Recommend
          </Typography>

          <TextField
            fullWidth
            label="Tên kênh"
            placeholder="SNL"
            margin="normal"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
          />

          <Button
            fullWidth
            variant="contained"
            onClick={recommendVideo}
            disabled={loading}
            sx={{ mt: 2 }}
          >
            {loading ? <CircularProgress size={24} /> : "Submit"}
          </Button>

          {video && (
            <Card sx={{ mt: 4, borderRadius: 2, overflow: "hidden" }}>
              {/* Thumbnail + Title + Copy */}
              <Box sx={{ position: "relative", width: "100%", pt: "56.25%" }}>
                <img
                  src={video.thumbnailsUrl}
                  alt={video.title}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    width: "100%",
                    bgcolor: "rgba(0,0,0,0.6)",
                    color: "#fff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    p: 1,
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: "bold" }}>
                    {video.title}
                  </Typography>
                  <Tooltip title="Copy title">
                    <IconButton
                      size="small"
                      sx={{ color: "#fff" }}
                      onClick={() => handleCopy(video.title)}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {/* Description + Copy */}
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <Typography
                    variant="body2"
                    color="textSecondary"
                    sx={{ flex: 1, whiteSpace: "pre-line" }}
                  >
                    {video.description.length > 100
                      ? video.description.slice(0, 100) + "..."
                      : video.description}
                  </Typography>
                  <Tooltip title="Copy description">
                    <IconButton
                      size="small"
                      onClick={() => handleCopy(video.description)}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>

                <Button
                  fullWidth
                  variant="contained"
                  color="error"
                  component={Link}
                  href={video.url}
                  target="_blank"
                  sx={{ mb: 1 }}
                >
                  Xem Shorts
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ mb: 1 }}
                  onClick={() => downloadThumbnail(video.thumbnailsUrl)}
                >
                  Download Thumbnail
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => downloadVideo(video.url)}
                  disabled={downloading}
                >
                  {downloading ? `Downloading... ${downloadProgress}%` : "Download Video"}
                </Button>

                {downloading && (
                  <LinearProgress
                    variant="determinate"
                    value={downloadProgress}
                    sx={{ mt: 1 }}
                  />
                )}

                {copyMessage && (
                  <Typography
                    color="success.main"
                    align="center"
                    sx={{ mt: 1 }}
                  >
                    {copyMessage}
                  </Typography>
                )}
              </CardContent>
            </Card>
          )}

          {error && (
            <Typography color="error" align="center" sx={{ mt: 2 }}>
              {error}
            </Typography>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}

export default App;
