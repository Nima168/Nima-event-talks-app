import urllib.request
import ssl
import xml.etree.ElementTree as ET

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
try:
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    with urllib.request.urlopen(req, context=ctx) as response:
        xml_data = response.read()
        
        # Parse XML
        root = ET.fromstring(xml_data)
        
        # Atom namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = root.findall('atom:entry', ns)
        print(f"Total entries found: {len(entries)}")
        
        for i, entry in enumerate(entries[:3]):
            title = entry.find('atom:title', ns)
            id_val = entry.find('atom:id', ns)
            updated = entry.find('atom:updated', ns)
            content = entry.find('atom:content', ns)
            summary = entry.find('atom:summary', ns)
            
            print(f"\n--- Entry {i+1} ---")
            print(f"Title: {title.text if title is not None else 'None'}")
            print(f"ID: {id_val.text if id_val is not None else 'None'}")
            print(f"Updated: {updated.text if updated is not None else 'None'}")
            if content is not None:
                print(f"Content length: {len(content.text or '')}")
                print(f"Content sample: {(content.text or '')[:300]}")
            if summary is not None:
                print(f"Summary length: {len(summary.text or '')}")
                print(f"Summary sample: {(summary.text or '')[:300]}")
                
except Exception as e:
    import sys
    print(f"Error: {e}", file=sys.stderr)
    sys.exit(1)
