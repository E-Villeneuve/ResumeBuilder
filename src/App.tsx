import { Download, FileDown, FileUp, Paintbrush, PencilLine, Plus, Redo2, RotateCcw, Star, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EditContext, type EditApi } from './components/InlineEdit';
import { Editor } from './components/Editor';
import { Preview } from './components/Preview';
import { ResumeSwitcher } from './components/ResumeSwitcher';
import { StylePanel } from './components/StylePanel';
import { sampleResume } from './sampleData';
import { BASE_NAME, useLibrary } from './store';
import { BASE_ID, type Resume, type RevealTarget } from './types';

export default function App() {
  const lib = useLibrary();
  const { active: resume, isBase, update, undo, redo, canUndo, canRedo } = lib;
  const [tab, setTab] = useState<'editor' | 'style'>('editor');
  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [focusName, setFocusName] = useState(0);
  const [reveal, setReveal] = useState<RevealTarget | null>(null);

  // Lets the preview edit text in place and open the matching card in the sidebar
  const editApi = useMemo<EditApi>(
    () => ({
      update,
      reveal: (ids) => {
        setTab('editor');
        setReveal((r) => ({ ids, n: (r?.n ?? 0) + 1 }));
      },
    }),
    [update],
  );
  const title = isBase ? BASE_NAME : resume.docName || 'Untitled resume';

  // After creating a resume, put the cursor in its name so it can be named right away
  useEffect(() => {
    if (!focusName) return;
    nameRef.current?.focus();
    nameRef.current?.select();
  }, [focusName]);

  const newFromBase = () => {
    lib.createFromBase();
    setFocusName((n) => n + 1);
  };

  const duplicate = () => {
    lib.duplicateActive();
    setFocusName((n) => n + 1);
  };

  // Global undo/redo shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  useEffect(() => {
    const appTitle = `${title} – Resume Builder`;
    document.title = appTitle;
    // The browser names the saved PDF after the page title, so use just the resume name while printing
    const before = () => (document.title = title);
    const after = () => (document.title = appTitle);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [title]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ ...resume, docName: title }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${title}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Resume;
      if (!data.personal || !Array.isArray(data.sections)) throw new Error('Not a resume file');
      lib.importResume(data);
    } catch (err) {
      alert(`Could not import file: ${(err as Error).message}`);
    }
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="tabs">
          <button type="button" className={tab === 'editor' ? 'active' : ''} onClick={() => setTab('editor')}>
            <PencilLine size={16} /> Editor
          </button>
          <button type="button" className={tab === 'style' ? 'active' : ''} onClick={() => setTab('style')}>
            <Paintbrush size={16} /> Style
          </button>
        </div>
        <div className="sidebar-scroll">
          {tab === 'editor' ? (
            <>
              <div className={`mode-note${isBase ? ' base' : ''}`}>
                {isBase ? (
                  <p>
                    This is your <b>Base Resume</b>. New resumes start as a copy of it.
                  </p>
                ) : (
                  <p>
                    Edits here only change <b>this resume</b>. Use the eye icons to hide anything that doesn't fit this
                    job. To change what future resumes start with, edit your Base Resume.
                  </p>
                )}
                {isBase ? (
                  <button type="button" className="btn-outline" onClick={newFromBase}>
                    <Plus size={15} /> New resume from base
                  </button>
                ) : (
                  <button type="button" className="btn-outline" onClick={() => lib.switchTo(BASE_ID)}>
                    <Star size={15} /> Edit Base Resume
                  </button>
                )}
              </div>
              <Editor key={lib.activeId} resume={resume} update={update} reveal={reveal} onRevealed={() => setReveal(null)} />
            </>
          ) : (
            <StylePanel style={resume.style} update={update} />
          )}
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          {isBase ? (
            <span className="doc-name base">
              <Star size={16} /> {BASE_NAME}
            </span>
          ) : (
            <label className="doc-name" title="Rename resume">
              <input
                ref={nameRef}
                value={resume.docName}
                placeholder="Name this resume"
                size={Math.max(10, resume.docName.length)}
                onChange={(e) =>
                  update((d) => {
                    d.docName = e.target.value;
                  }, 'docName')
                }
              />
              <PencilLine size={16} />
            </label>
          )}
          <ResumeSwitcher
            library={lib.library}
            activeId={lib.activeId}
            onSwitch={lib.switchTo}
            onNew={newFromBase}
            onDuplicate={duplicate}
            onDelete={() => confirm(`Delete "${title}"? This can't be undone.`) && lib.deleteResume(lib.activeId)}
          />

          <div className="topbar-group">
            <button type="button" className="icon-btn" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
              <Undo2 size={18} />
            </button>
            <button type="button" className="icon-btn" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
              <Redo2 size={18} />
            </button>
          </div>

          <div className="topbar-spacer" />

          <label className="toggle">
            Fit to one page
            <input
              type="checkbox"
              checked={resume.style.fitToPage}
              onChange={(e) =>
                update((d) => {
                  d.style.fitToPage = e.target.checked;
                })
              }
            />
            <span className="switch" />
          </label>

          <div className="topbar-group">
            <button type="button" className="icon-btn" onClick={exportJson} title="Save as JSON file">
              <FileDown size={18} />
            </button>
            <button type="button" className="icon-btn" onClick={() => fileRef.current?.click()} title="Open JSON file as a new resume">
              <FileUp size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Replace this resume with the sample"
              onClick={() =>
                confirm("Replace this resume's content with the sample? (You can undo this.)") &&
                lib.replaceActive(sampleResume())
              }
            >
              <RotateCcw size={18} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = '';
              }}
            />
          </div>

          <button type="button" className="btn-primary" onClick={() => window.print()} title="Print or save as PDF">
            <Download size={16} /> PDF
          </button>
        </div>

        <EditContext.Provider value={editApi}>
          <Preview resume={resume} />
        </EditContext.Provider>
      </main>
    </div>
  );
}
