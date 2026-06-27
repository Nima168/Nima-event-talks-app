# 📊 BigQuery Release Notes Explorer

> A sleek, dark-mode web app to browse, filter, and tweet Google Cloud BigQuery release notes — built with Python Flask and vanilla HTML/CSS/JS.

![Python](https://img.shields.io/badge/Python-3.13-blue?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1.3-black?logo=flask&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)
![Status](https://img.shields.io/badge/Status-Active-brightgreen)

---

## ✨ Features

- 🔄 **Live Feed** — Fetches the official BigQuery Atom XML feed from Google Cloud in real time
- 📅 **Timeline View** — Displays release notes as a scrollable, dated timeline
- 🏷️ **Type Badges** — Colour-coded `Feature`, `Change`, and `Other` badges per update
- 🔍 **Live Search** — Instantly filter updates by keyword across all content
- 🎛️ **Type Filter** — Sidebar buttons to isolate specific update categories
- 🐦 **Tweet Any Update** — Select a card and share it to X/Twitter via Web Intent
- 📊 **Stats Panel** — Live counts of total entries, features, changes, and others
- 🔔 **Toast Notifications** — Non-blocking success feedback on actions
- 💅 **Premium Dark UI** — Glassmorphism design with smooth micro-animations

---

## 🖼️ App Structure

```
agy-cli-projects/
├── app.py                    # Flask server — fetches & parses XML feed, serves JSON API
├── templates/
│   └── index.html            # Single-page HTML app shell
├── static/
│   ├── css/
│   │   └── style.css         # Dark glassmorphism design system
│   └── js/
│       └── main.js           # All client-side logic (fetch, render, filter, tweet)
├── project_deep_dive.md      # Architecture & flow documentation
├── test_feed.py              # Feed inspection/debug utility script
├── news.txt                  # Sample news content
├── summary.txt               # Summary of news content
├── .gitignore                # Python/Flask gitignore rules
└── README.md                 # This file
```

---

## 🏗️ Architecture

```
  Google Cloud CDN
  (bigquery-release-notes.xml)
          │
          │  HTTPS (server-to-server)
          ▼
  ┌─────────────────────┐
  │   Flask Server      │  GET /                   → serves index.html
  │   app.py            │  GET /api/release-notes  → returns parsed JSON
  └────────┬────────────┘
           │  HTTP localhost:5000
           ▼
  ┌─────────────────────┐
  │   Browser (JS)      │  Renders timeline, applies filters, handles Twitter sharing
  └─────────────────────┘
```

The browser **never contacts Google directly** — all feed fetching and XML-to-JSON parsing happens on the Flask server, keeping the client clean and simple.

---

## 🚀 Getting Started

### Prerequisites

- Python 3.10+
- pip or conda

### 1. Clone the repository

```bash
git clone https://github.com/Nima168/Nima-event-talks-app.git
cd Nima-event-talks-app
```

### 2. Install dependencies

```bash
pip install flask requests beautifulsoup4
```

Or with conda:

```bash
conda install flask requests
pip install beautifulsoup4
```

### 3. Run the app

```bash
python app.py
```

### 4. Open in your browser

```
http://localhost:5000
```

---

## 🔌 API Reference

### `GET /`
Returns the main HTML page.

---

### `GET /api/release-notes`

Fetches and parses the BigQuery release notes feed. Returns structured JSON.

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "date": "June 25, 2026",
      "id": "tag:google.com,2016:bigquery-release-notes#June_25_2026",
      "updated": "2026-06-25T00:00:00-07:00",
      "updates": [
        {
          "type": "Feature",
          "html": "<p>You can now use <a href='...'>ML.GENERATE_TEXT</a>...</p>",
          "text": "You can now use ML.GENERATE_TEXT..."
        }
      ]
    }
  ]
}
```

**Response (500 — on error):**
```json
{
  "success": false,
  "error": "Failed to resolve 'docs.cloud.google.com'"
}
```

---

## 🐦 Twitter Sharing

Clicking **"Tweet Selected Update"** or the **𝕏 button** on any card opens a Twitter Web Intent popup pre-filled with:

```
BigQuery Update [Feature]: You can now use ML.GENERATE_TEXT...

Read details: https://cloud.google.com/bigquery/docs/release-notes
#GoogleCloud #BigQuery
```

The tweet text is automatically trimmed to fit within Twitter's **280-character limit**.

---

## 🧰 Dependencies

| Package | Version | Purpose |
|---|---|---|
| `flask` | 3.1.3 | Web framework — routes, templating, JSON responses |
| `beautifulsoup4` | 4.x | Parses HTML embedded inside the XML feed entries |
| `requests` | 2.x | (available) HTTP client — alternative to urllib |
| `xml.etree.ElementTree` | stdlib | Parses the Atom XML feed structure |
| `ssl` | stdlib | Custom HTTPS context for SSL bypass on Windows |
| `urllib.request` | stdlib | Makes HTTPS requests to Google's CDN |

---

## 📖 Documentation

For a full technical deep dive — including server/client breakdown, request/response flows, and architecture diagrams — see [`project_deep_dive.md`](./project_deep_dive.md).

---

## 🗺️ Roadmap

- [ ] Pagination — load more entries beyond the 30 in the current feed window
- [ ] Bookmarks — save favourite updates to localStorage
- [ ] Dark/Light mode toggle
- [ ] Export updates as CSV or PDF
- [ ] Email digest — send a daily summary of BigQuery updates

---

## 🙏 Acknowledgements

- [Google Cloud BigQuery Release Notes Feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml) — the live data source
- [Font Awesome](https://fontawesome.com/) — icons
- [Google Fonts — Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) — typography

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
