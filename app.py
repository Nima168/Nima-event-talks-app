import ssl
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    req = urllib.request.Request(
        FEED_URL, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    
    with urllib.request.urlopen(req, context=ctx) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = root.findall('atom:entry', ns)
    parsed_entries = []
    
    for entry in entries:
        title_el = entry.find('atom:title', ns)
        id_el = entry.find('atom:id', ns)
        updated_el = entry.find('atom:updated', ns)
        content_el = entry.find('atom:content', ns)
        
        date_str = title_el.text if title_el is not None else "Unknown Date"
        entry_id = id_el.text if id_el is not None else ""
        updated_val = updated_el.text if updated_el is not None else ""
        content_html = content_el.text if content_el is not None else ""
        
        # Parse the HTML content of each entry to extract sub-updates
        soup = BeautifulSoup(content_html, 'html.parser')
        updates = []
        
        h3s = soup.find_all('h3')
        if not h3s:
            # Fallback if there are no h3 tags
            text_content = soup.get_text().strip()
            if text_content:
                updates.append({
                    "type": "General",
                    "html": content_html,
                    "text": text_content
                })
        else:
            for h3 in h3s:
                update_type = h3.get_text().strip()
                
                # Gather sibling nodes until the next h3 tag
                sibling_elements = []
                sibling = h3.next_sibling
                while sibling and sibling.name != 'h3':
                    sibling_elements.append(sibling)
                    sibling = sibling.next_sibling
                
                # Build parsed HTML and text for this specific update
                helper_soup = BeautifulSoup('', 'html.parser')
                for elem in sibling_elements:
                    import copy
                    helper_soup.append(copy.copy(elem))
                
                update_html = str(helper_soup)
                update_text = helper_soup.get_text().strip()
                
                # Clean up multiple whitespaces/newlines for sharing
                clean_text = " ".join(update_text.split())
                
                if clean_text:
                    updates.append({
                        "type": update_type,
                        "html": update_html,
                        "text": clean_text
                    })
        
        parsed_entries.append({
            "date": date_str,
            "id": entry_id,
            "updated": updated_val,
            "updates": updates
        })
        
    return parsed_entries

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        notes = fetch_and_parse_feed()
        return jsonify({
            "success": True,
            "data": notes
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
