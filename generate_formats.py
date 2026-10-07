import os
import json
import glob
import datetime

now = datetime.datetime.now().isoformat()
files = sorted(glob.glob('knowledge_base/*.md'))
docs = []

for f in files:
    with open(f, 'r', encoding='utf-8') as fh:
        content = fh.read()
    
    lines = content.split('\n')
    doc_id = ''
    title = ''
    category = ''
    version = '1.0'
    status = 'APPROVED'
    source = 'Zyngram Official'
    
    for l in lines[:15]:
        if l.startswith('# '):
            parts = l.replace('# ', '').split(':', 1)
            title = parts[-1].strip() if len(parts) > 1 else parts[0].strip()
        if 'Document ID' in l:
            doc_id = l.split(':', 1)[-1].strip().replace('*', '')
        if 'Category' in l:
            category = l.split(':', 1)[-1].strip().replace('*', '')
        if 'Version' in l:
            version = l.split(':', 1)[-1].strip().replace('*', '')
        if 'Status' in l:
            status = l.split(':', 1)[-1].strip().replace('*', '')
        if 'Source' in l:
            source = l.split(':', 1)[-1].strip().replace('*', '')
            
    doc = {
        'id': doc_id,
        'title': title,
        'category': category,
        'content': content,
        'source': source,
        'version': version,
        'status': status,
        'created_at': now,
        'updated_at': now
    }
    docs.append(doc)
    
    txt_path = f.replace('.md', '.txt')
    with open(txt_path, 'w', encoding='utf-8') as th:
        th.write(content)

with open('knowledge_base/approved_documents.json', 'w', encoding='utf-8') as jh:
    json.dump(docs, jh, indent=2)

print(f'Successfully processed {len(docs)} documents into JSON and TXT formats.')
for d in docs:
    print(f"  - {d['id']}: {d['title']} ({d['category']})")
