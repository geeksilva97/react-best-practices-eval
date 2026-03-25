'use client'

// Bundle size: ~350KB (includes formatting toolbar, markdown parser, syntax highlighting)
// This component should NOT be included in the initial JavaScript bundle

import { useState } from 'react'

export default function RichTextEditor({ initialContent = '' }: { initialContent?: string }) {
  const [content, setContent] = useState(initialContent)

  return (
    <div className="editor">
      <div className="toolbar">
        <button>Bold</button>
        <button>Italic</button>
        <button>Code</button>
        <button>Link</button>
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Start writing..."
        rows={20}
      />
      <div className="preview">
        <h3>Preview</h3>
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </div>
    </div>
  )
}
