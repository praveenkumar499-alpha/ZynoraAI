const fs = require('fs');
const path = require('path');
const { db } = require('./db');

/**
 * Clean and normalize text: removes control chars, strips excess whitespace
 */
function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // remove invisible control characters
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Splits document content into coherent chunks preserving section headers
 */
function splitIntoChunks(doc, maxChunkChars = 750, overlapChars = 100) {
  const chunks = [];
  const content = doc.content || '';
  
  // Try splitting by Markdown headings first
  const sections = content.split(/\n(?=##?#?\s+)/);
  
  let chunkIndex = 0;
  for (const rawSec of sections) {
    const sectionText = cleanText(rawSec);
    if (!sectionText) continue;

    // Filter out pure metadata header blocks (e.g. Document ID, Version, Status, Title only)
    const substantiveProse = sectionText
      .replace(/^#+.*$/gm, '')
      .replace(/^-\s*\*\*.*$/gm, '')
      .replace(/---+/g, '')
      .trim();

    if (substantiveProse.length < 35) {
      continue;
    }

    // Detect section title if present
    let sectionTitle = 'General';
    const headingMatch = sectionText.match(/^(?:##?#?\s*)([^\n]+)/);
    if (headingMatch) {
      sectionTitle = headingMatch[1].replace(/[#*`_]/g, '').trim();
    }

    // If section fits within chunk limit, keep as single chunk
    if (sectionText.length <= maxChunkChars) {
      chunkIndex++;
      chunks.push({
        id: `${doc.id}_chk_${chunkIndex}`,
        document_id: doc.id,
        title: doc.title,
        category: doc.category,
        section: sectionTitle,
        version: doc.version,
        source: doc.source,
        status: doc.status,
        content: sectionText,
        chunk_index: chunkIndex,
        created_at: new Date().toISOString()
      });
    } else {
      // Split section by paragraphs or sentences with overlap
      const paragraphs = sectionText.split(/\n\s*\n/);
      let currentBuffer = '';
      
      for (const p of paragraphs) {
        const cleanP = cleanText(p);
        if (!cleanP) continue;

        if ((currentBuffer + '\n\n' + cleanP).length > maxChunkChars && currentBuffer.length > 0) {
          chunkIndex++;
          chunks.push({
            id: `${doc.id}_chk_${chunkIndex}`,
            document_id: doc.id,
            title: doc.title,
            category: doc.category,
            section: sectionTitle,
            version: doc.version,
            source: doc.source,
            status: doc.status,
            content: currentBuffer.trim(),
            chunk_index: chunkIndex,
            created_at: new Date().toISOString()
          });
          // Preserve overlap
          const words = currentBuffer.split(' ');
          currentBuffer = words.slice(Math.max(0, words.length - 15)).join(' ') + '\n\n' + cleanP;
        } else {
          currentBuffer = currentBuffer ? currentBuffer + '\n\n' + cleanP : cleanP;
        }
      }

      if (currentBuffer.trim().length > 0) {
        chunkIndex++;
        chunks.push({
          id: `${doc.id}_chk_${chunkIndex}`,
          document_id: doc.id,
          title: doc.title,
          category: doc.category,
          section: sectionTitle,
          version: doc.version,
          source: doc.source,
          status: doc.status,
          content: currentBuffer.trim(),
          chunk_index: chunkIndex,
          created_at: new Date().toISOString()
        });
      }
    }
  }

  return chunks;
}

/**
 * Parser for Markdown (.md)
 */
function parseMarkdownFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const baseName = path.basename(filePath, '.md');
  const lines = content.split('\n');

  let id = baseName.split('_')[0] || 'KB_DOC';
  let title = baseName.replace(/_/g, ' ');
  let category = 'Company';
  let version = '1.0';
  let status = 'APPROVED';
  let source = 'Zyngram Official';

  for (const l of lines.slice(0, 15)) {
    if (l.startsWith('# ')) {
      const colonIdx = l.indexOf(':');
      title = colonIdx !== -1 ? l.slice(colonIdx + 1).trim() : l.replace(/^#+\s*/, '').trim();
    }
    if (l.includes('Document ID')) {
      const colonIdx = l.indexOf(':');
      if (colonIdx !== -1) id = l.slice(colonIdx + 1).replace(/[*_]/g, '').trim();
    }
    if (l.includes('Category')) {
      const colonIdx = l.indexOf(':');
      if (colonIdx !== -1) category = l.slice(colonIdx + 1).replace(/[*_]/g, '').trim();
    }
    if (l.includes('Version')) {
      const colonIdx = l.indexOf(':');
      if (colonIdx !== -1) version = l.slice(colonIdx + 1).replace(/[*_]/g, '').trim();
    }
    if (l.includes('Status')) {
      const colonIdx = l.indexOf(':');
      if (colonIdx !== -1) status = l.slice(colonIdx + 1).replace(/[*_]/g, '').trim();
    }
    if (l.includes('Source')) {
      const colonIdx = l.indexOf(':');
      if (colonIdx !== -1) source = l.slice(colonIdx + 1).replace(/[*_]/g, '').trim();
    }
  }

  return [{
    id,
    title,
    category,
    content: cleanText(content),
    source,
    version,
    status,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }];
}

/**
 * Parser for Plain Text (.txt)
 */
function parseTxtFile(filePath) {
  return parseMarkdownFile(filePath); // Similar structure with line-by-line metadata
}

/**
 * Parser for JSON (.json)
 */
function parseJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  const docs = Array.isArray(parsed) ? parsed : [parsed];

  return docs.map((d, i) => ({
    id: d.id || `KB_JSON_${i + 1}`,
    title: d.title || 'Untitled Document',
    category: d.category || 'General',
    content: cleanText(d.content || ''),
    source: d.source || 'Zyngram JSON Source',
    version: d.version || '1.0',
    status: d.status || 'APPROVED',
    created_at: d.created_at || new Date().toISOString(),
    updated_at: d.updated_at || new Date().toISOString()
  }));
}

/**
 * Ingests a document and generates chunks into SQLite
 */
function saveDocumentAndChunks(doc) {
  const now = new Date().toISOString();
  const safeDoc = {
    ...doc,
    source: doc.source || 'Zyngram Administration',
    version: doc.version || '1.0',
    status: (doc.status || 'APPROVED').toUpperCase(),
    created_at: doc.created_at || now,
    updated_at: now
  };

  const insertDoc = db.prepare(`
    INSERT INTO knowledge_documents (id, title, category, content, source, version, status, created_at, updated_at)
    VALUES (@id, @title, @category, @content, @source, @version, @status, @created_at, @updated_at)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      category = excluded.category,
      content = excluded.content,
      source = excluded.source,
      version = excluded.version,
      status = excluded.status,
      updated_at = excluded.updated_at
  `);

  insertDoc.run(safeDoc);

  // Clear existing chunks for this document
  db.prepare('DELETE FROM knowledge_chunks WHERE document_id = ?').run(safeDoc.id);

  // Generate new chunks
  const chunks = splitIntoChunks(safeDoc);
  const insertChunk = db.prepare(`
    INSERT INTO knowledge_chunks (id, document_id, title, category, section, version, source, status, content, chunk_index, created_at)
    VALUES (@id, @document_id, @title, @category, @section, @version, @source, @status, @content, @chunk_index, @created_at)
  `);

  const insertMany = db.transaction((chunkList) => {
    for (const chunk of chunkList) {
      insertChunk.run(chunk);
    }
  });

  insertMany(chunks);
  return chunks.length;
}

/**
 * Master Ingestion function
 * Reads all files from knowledge_base directory and stores them in SQLite
 */
function ingestKnowledgeBase(kbDir) {
  const targetDir = kbDir || path.join(__dirname, '../knowledge_base');
  if (!fs.existsSync(targetDir)) {
    console.warn(`[Ingestion] Directory ${targetDir} does not exist.`);
    return { docsCount: 0, chunksCount: 0 };
  }

  console.log(`[Ingestion] Scanning ${targetDir} for TXT, Markdown, and JSON documents...`);

  // To avoid duplicates when both .md and .json exist, prioritize .json or .md
  // We will ingest the .json file if available, otherwise .md files
  let docsToIngest = [];
  const jsonMaster = path.join(targetDir, 'approved_documents.json');

  if (fs.existsSync(jsonMaster)) {
    console.log('[Ingestion] Ingesting approved master JSON document store...');
    docsToIngest = parseJsonFile(jsonMaster);
  } else {
    const files = fs.readdirSync(targetDir);
    for (const f of files) {
      const fullPath = path.join(targetDir, f);
      if (f.endsWith('.md')) {
        docsToIngest.push(...parseMarkdownFile(fullPath));
      } else if (f.endsWith('.txt')) {
        // Only if md doesn't already cover it
        const base = f.replace('.txt', '');
        if (!docsToIngest.some(d => d.id.startsWith(base))) {
          docsToIngest.push(...parseTxtFile(fullPath));
        }
      }
    }
  }

  let totalChunks = 0;
  for (const doc of docsToIngest) {
    const chunkCount = saveDocumentAndChunks(doc);
    totalChunks += chunkCount;
  }

  console.log(`[Ingestion] Ingestion Complete! Stored ${docsToIngest.length} documents and ${totalChunks} chunks in database.`);
  return { docsCount: docsToIngest.length, chunksCount: totalChunks };
}

module.exports = {
  cleanText,
  splitIntoChunks,
  parseMarkdownFile,
  parseTxtFile,
  parseJsonFile,
  saveDocumentAndChunks,
  ingestKnowledgeBase
};
