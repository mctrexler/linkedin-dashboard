"""Prepare source-grounded LinkedIn summary candidates offline; never modify source files."""
import argparse
import datetime as dt
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit


def canonical_url(url):
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.hostname not in ('www.linkedin.com', 'linkedin.com'):
        raise ValueError('Invalid LinkedIn origin')
    if not re.match(r'^/(posts/|pulse/|feed/update/)', parsed.path):
        raise ValueError('Unsupported LinkedIn post URL')
    return urlunsplit(('https', 'www.linkedin.com', parsed.path.rstrip('/') + '/', '', ''))


def post_key(url):
    match = re.search(r'(?:activity[:\-]|ugcPost:|share:)(\d+)', url)
    return 'activity:' + match[1] if match else canonical_url(url).lower()


def parse_summary(path):
    raw = path.read_bytes()
    text = raw.decode('utf-8-sig').replace('\r\n', '\n')
    fields = dict(re.findall(r'^- \*\*(.+?):\*\*\s*(.+)$', text, re.M))
    url = canonical_url(fields.get('Original LinkedIn URL', ''))
    title = re.search(r'^# (.+)$', text, re.M)
    author = fields.get('Main author', '').strip()
    executive = re.search(r'^## (?:Executive Summary|Post Review|Review of the Post)\s*\n(.*?)(?=^## |\Z)', text, re.M | re.S)
    if not title or not author or not executive:
        raise ValueError('Missing title, author, or executive summary')
    display_title = title[1].strip()
    if display_title.startswith(author + ' - '):
        display_title = display_title[len(author) + 3:]
    # Retain every summary section, even when a Post Review appears before an Executive Summary.
    body = re.search(r'^## (?!Metadata\b).+', text, re.M)
    full = '# ' + display_title + '\n\n' + text[body.start():].strip()
    date_raw = fields.get('Post date', fields.get('Estimated post date', ''))
    day_match = re.match(r'^(\d{4}-\d{2}-\d{2})\b', date_raw)
    date = day_match[1] if day_match else ''
    if date:
        dt.date.fromisoformat(date)
    week = fields.get('ISO week', '').strip()
    if week and not re.fullmatch(r'\d{4}-W\d{2}', week):
        raise ValueError('Unexpected ISO week')
    estimated = any(word in date_raw.lower() for word in ('estimated', 'inferred', 'approx')) or 'Estimated post date' in fields
    precision = ('estimated_day' if estimated else 'day') if date else ('week' if week else 'unknown')
    preview = re.sub(r'\s+', ' ', executive[1]).strip()
    if len(preview) > 650:
        preview = preview[:650].rsplit(' ', 1)[0] + '…'
    issues = []
    if estimated:
        issues.append('Supplied date is estimated/inferred: ' + date_raw)
    if not date:
        issues.append('No exact post date supplied; retained ISO week where available')
    key = post_key(url)
    return {'Publication status': 'Ready', 'Author': author, 'Title': display_title,
            'Publication date': date, 'Date precision': precision, 'ISO week': week,
            'Tags': fields.get('Tags', ''), 'LinkedIn URL': url, 'Summary preview': preview,
            'Record ID': 'li-' + hashlib.sha256(key.encode()).hexdigest()[:24],
            'Full summary Markdown': full, 'Source path': str(path),
            'Source SHA256': hashlib.sha256(raw).hexdigest(),
            'Summary SHA256': hashlib.sha256(full.encode()).hexdigest(),
            'Date captured': fields.get('Date captured', ''), 'Review issues': '; '.join(issues),
            '_post_key': key, '_date_raw': date_raw}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.exists():
        raise ValueError('Choose a new output version')
    records, held, excluded, seen = [], [], [], {}
    for path in sorted(args.source.glob('*.md')):
        if path.name.upper() in ('AGENTS.MD', 'README.MD') or 'Comment Suggestions' in path.name:
            excluded.append(path.name)
            continue
        try:
            record = parse_summary(path)
            if record['_post_key'] in seen:
                held.append({'file': path.name, 'issue': 'Duplicate source post identifier', 'other': seen[record['_post_key']]})
                continue
            seen[record['_post_key']] = path.name
            records.append(record)
        except (ValueError, UnicodeError) as error:
            held.append({'file': path.name, 'issue': str(error)})
    args.output.mkdir(parents=True)
    (args.output / 'candidates.json').write_text(json.dumps({'records': records, 'held': held, 'excluded': excluded}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'candidates': len(records), 'held': held, 'excluded': excluded,
                      'estimated_dates': sum(r['Date precision'] == 'estimated_day' for r in records),
                      'source_files_changed': False, 'sheet_modified': False}, indent=2))


if __name__ == '__main__':
    main()
