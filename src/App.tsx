import React, { useState, useEffect, useRef, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Search, X, Menu, Moon, Sun, Grid3X3, List, Pin, Archive,
  Trash2, Tag, Plus, Palette, Image, Check, Edit3, MoreVertical,
  Pencil, ArchiveRestore, RefreshCcw,
} from 'lucide-react';
import { Note, Label, NoteColor, ViewMode, ActiveSection } from './types';
import * as db from './db';

// ─── Color maps ───────────────────────────────────────────────────────────────
const COLOR_BG: Record<NoteColor, { light: string; dark: string }> = {
  default: { light: 'bg-white', dark: 'bg-[#1e1e1e]' },
  red:     { light: 'bg-[#f28b82]', dark: 'bg-[#77172e]' },
  orange:  { light: 'bg-[#fbbc04]', dark: 'bg-[#692b17]' },
  yellow:  { light: 'bg-[#fff475]', dark: 'bg-[#7c4a03]' },
  green:   { light: 'bg-[#ccff90]', dark: 'bg-[#0d652d]' },
  teal:    { light: 'bg-[#a8f0f4]', dark: 'bg-[#00525f]' },
  blue:    { light: 'bg-[#aecbfa]', dark: 'bg-[#1a3a5c]' },
  purple:  { light: 'bg-[#d7aefb]', dark: 'bg-[#4a0e8f]' },
  pink:    { light: 'bg-[#fdcfe8]', dark: 'bg-[#7a1f5e]' },
  brown:   { light: 'bg-[#e6c9a8]', dark: 'bg-[#442e1a]' },
  gray:    { light: 'bg-[#e8eaed]', dark: 'bg-[#3c3c3c]' },
};

const COLOR_BORDER: Record<NoteColor, { light: string; dark: string }> = {
  default: { light: 'border-gray-200', dark: 'border-gray-700' },
  red:     { light: 'border-[#f28b82]', dark: 'border-[#77172e]' },
  orange:  { light: 'border-[#fbbc04]', dark: 'border-[#692b17]' },
  yellow:  { light: 'border-[#fff475]', dark: 'border-[#7c4a03]' },
  green:   { light: 'border-[#ccff90]', dark: 'border-[#0d652d]' },
  teal:    { light: 'border-[#a8f0f4]', dark: 'border-[#00525f]' },
  blue:    { light: 'border-[#aecbfa]', dark: 'border-[#1a3a5c]' },
  purple:  { light: 'border-[#d7aefb]', dark: 'border-[#4a0e8f]' },
  pink:    { light: 'border-[#fdcfe8]', dark: 'border-[#7a1f5e]' },
  brown:   { light: 'border-[#e6c9a8]', dark: 'border-[#442e1a]' },
  gray:    { light: 'border-[#e8eaed]', dark: 'border-[#3c3c3c]' },
};

const COLORS: { id: NoteColor; label: string }[] = [
  { id: 'default', label: 'Predeterminado' },
  { id: 'red',     label: 'Rojo' },
  { id: 'orange',  label: 'Naranja' },
  { id: 'yellow',  label: 'Amarillo' },
  { id: 'green',   label: 'Verde' },
  { id: 'teal',    label: 'Verde azulado' },
  { id: 'blue',    label: 'Azul' },
  { id: 'purple',  label: 'Morado' },
  { id: 'pink',    label: 'Rosa' },
  { id: 'brown',   label: 'Marrón' },
  { id: 'gray',    label: 'Gris' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function cn(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

function getBgClass(color: NoteColor, dark: boolean) {
  return dark ? COLOR_BG[color].dark : COLOR_BG[color].light;
}
function getBorderClass(color: NoteColor, dark: boolean) {
  return dark ? COLOR_BORDER[color].dark : COLOR_BORDER[color].light;
}

// ─── ColorDot (for palette) ───────────────────────────────────────────────────
const COLOR_SWATCH: Record<NoteColor, string> = {
  default: 'bg-white border border-gray-400',
  red:     'bg-[#f28b82]',
  orange:  'bg-[#fbbc04]',
  yellow:  'bg-[#fff475]',
  green:   'bg-[#ccff90]',
  teal:    'bg-[#a8f0f4]',
  blue:    'bg-[#aecbfa]',
  purple:  'bg-[#d7aefb]',
  pink:    'bg-[#fdcfe8]',
  brown:   'bg-[#e6c9a8]',
  gray:    'bg-[#e8eaed]',
};

// ─── CreateNote component ─────────────────────────────────────────────────────
interface CreateNoteProps {
  dark: boolean;
  labels: Label[];
  onSave: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'archived' | 'deleted'>) => void;
}

function CreateNote({ dark, labels, onSave }: CreateNoteProps) {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('default');
  const [pinned, setPinned] = useState(false);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [showPalette, setShowPalette] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const reset = useCallback(() => {
    setExpanded(false);
    setTitle('');
    setContent('');
    setColor('default');
    setPinned(false);
    setSelectedLabels([]);
    setImageUrl('');
    setShowPalette(false);
    setShowLabels(false);
    setShowImage(false);
  }, []);

  const handleSave = useCallback(() => {
    if (!title.trim() && !content.trim() && !imageUrl) { reset(); return; }
    onSave({ title, content, color, pinned, labelIds: selectedLabels, imageUrl: imageUrl || undefined });
    reset();
  }, [title, content, color, pinned, selectedLabels, imageUrl, onSave, reset]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleSave();
      }
    }
    if (expanded) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [expanded, handleSave]);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageUrl(ev.target?.result as string);
      setShowImage(false);
    };
    reader.readAsDataURL(file);
  };

  const toggleLabel = (id: string) => {
    setSelectedLabels(prev => prev.includes(id) ? prev.filter(l => l !== id) : [...prev, id]);
  };

  const borderC = getBorderClass(color, dark);
  const bgC = getBgClass(color, dark);

  return (
    <div ref={containerRef} className="w-full max-w-xl mx-auto mb-6 relative z-20">
      <div className={cn('rounded-xl shadow-md border transition-all', bgC, borderC)}>
        {/* Image preview */}
        {imageUrl && (
          <div className="relative">
            <img src={imageUrl} alt="nota" className="w-full rounded-t-xl object-cover max-h-48" />
            <button
              className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5 text-white hover:bg-black/70"
              onClick={() => setImageUrl('')}
            ><X size={14} /></button>
          </div>
        )}
        {!expanded ? (
          <div
            className={cn('flex items-center px-4 py-3 cursor-text rounded-xl', dark ? 'text-gray-400' : 'text-gray-500')}
            onClick={() => setExpanded(true)}
          >
            <span className="flex-1 text-sm">Crear una nota...</span>
            <button className={cn('p-1 rounded-full', dark ? 'hover:bg-white/10' : 'hover:bg-black/5')} onClick={(e) => { e.stopPropagation(); setShowImage(true); setExpanded(true); }}>
              <Image size={18} />
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center px-4 pt-3">
              <input
                autoFocus
                className={cn('flex-1 bg-transparent font-medium text-base outline-none placeholder:text-gray-400', dark ? 'text-white' : 'text-gray-800')}
                placeholder="Título"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
              <button
                className={cn('p-1.5 rounded-full transition-colors', pinned ? 'text-amber-500' : dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
                onClick={() => setPinned(p => !p)}
                title="Fijar nota"
              >
                <Pin size={16} fill={pinned ? 'currentColor' : 'none'} />
              </button>
            </div>
            <textarea
              className={cn('w-full bg-transparent px-4 py-2 text-sm outline-none resize-none placeholder:text-gray-400', dark ? 'text-white' : 'text-gray-800')}
              placeholder="Crear una nota..."
              rows={3}
              value={content}
              onChange={e => setContent(e.target.value)}
            />
            {/* Selected labels */}
            {selectedLabels.length > 0 && (
              <div className="flex flex-wrap gap-1 px-4 pb-2">
                {selectedLabels.map(lid => {
                  const lbl = labels.find(l => l.id === lid);
                  return lbl ? (
                    <span key={lid} className={cn('text-xs rounded-full px-2 py-0.5 flex items-center gap-1', dark ? 'bg-white/10 text-gray-300' : 'bg-black/5 text-gray-600')}>
                      {lbl.name}
                      <X size={10} className="cursor-pointer" onClick={() => toggleLabel(lid)} />
                    </span>
                  ) : null;
                })}
              </div>
            )}
            {/* Toolbar */}
            <div className={cn('flex items-center justify-between px-2 py-1 border-t', dark ? 'border-gray-700' : 'border-gray-100')}>
              <div className="flex items-center gap-0.5">
                {/* Color palette */}
                <div className="relative">
                  <button
                    className={cn('p-2 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
                    onClick={() => { setShowPalette(p => !p); setShowLabels(false); setShowImage(false); }}
                    title="Color de fondo"
                  ><Palette size={16} /></button>
                  {showPalette && (
                    <div className={cn('absolute bottom-10 left-0 flex gap-1.5 p-2 rounded-xl shadow-xl border z-50', dark ? 'bg-[#2d2d2d] border-gray-600' : 'bg-white border-gray-200')}>
                      {COLORS.map(c => (
                        <button
                          key={c.id}
                          className={cn('w-6 h-6 rounded-full transition-transform hover:scale-110', COLOR_SWATCH[c.id], color === c.id ? 'ring-2 ring-offset-1 ring-blue-500' : '')}
                          title={c.label}
                          onClick={() => { setColor(c.id); setShowPalette(false); }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {/* Image */}
                <div className="relative">
                  <button
                    className={cn('p-2 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
                    onClick={() => { setShowImage(p => !p); setShowPalette(false); setShowLabels(false); }}
                    title="Agregar imagen"
                  ><Image size={16} /></button>
                  {showImage && (
                    <div className={cn('absolute bottom-10 left-0 p-3 rounded-xl shadow-xl border z-50 w-64', dark ? 'bg-[#2d2d2d] border-gray-600 text-white' : 'bg-white border-gray-200 text-gray-800')}>
                      <p className="text-xs font-medium mb-2">Agregar imagen</p>
                      <input
                        type="text"
                        placeholder="URL de imagen..."
                        className={cn('w-full text-xs border rounded-lg px-2 py-1.5 outline-none mb-2', dark ? 'bg-[#3a3a3a] border-gray-600 text-white placeholder:text-gray-500' : 'bg-white border-gray-300 text-gray-800')}
                        onKeyDown={e => { if (e.key === 'Enter') { setImageUrl((e.target as HTMLInputElement).value); setShowImage(false); } }}
                      />
                      <button
                        className="text-xs text-blue-500 hover:underline"
                        onClick={() => fileInputRef.current?.click()}
                      >O subir desde dispositivo</button>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
                    </div>
                  )}
                </div>
                {/* Labels */}
                {labels.length > 0 && (
                  <div className="relative">
                    <button
                      className={cn('p-2 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
                      onClick={() => { setShowLabels(p => !p); setShowPalette(false); setShowImage(false); }}
                      title="Etiquetas"
                    ><Tag size={16} /></button>
                    {showLabels && (
                      <div className={cn('absolute bottom-10 left-0 rounded-xl shadow-xl border z-50 w-48 py-1', dark ? 'bg-[#2d2d2d] border-gray-600' : 'bg-white border-gray-200')}>
                        {labels.map(lbl => (
                          <button
                            key={lbl.id}
                            className={cn('flex items-center gap-2 w-full px-3 py-1.5 text-sm transition-colors', dark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100')}
                            onClick={() => toggleLabel(lbl.id)}
                          >
                            <span className={cn('w-4 h-4 rounded border flex items-center justify-center flex-shrink-0', selectedLabels.includes(lbl.id) ? 'bg-blue-500 border-blue-500' : dark ? 'border-gray-500' : 'border-gray-400')}>
                              {selectedLabels.includes(lbl.id) && <Check size={10} className="text-white" />}
                            </span>
                            {lbl.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <button
                className={cn('text-sm px-3 py-1.5 rounded-lg font-medium transition-colors', dark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-black/5 text-gray-600')}
                onClick={handleSave}
              >Listo</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── NoteCard component ───────────────────────────────────────────────────────
interface NoteCardProps {
  note: Note;
  dark: boolean;
  labels: Label[];
  viewMode: ViewMode;
  isTrash: boolean;
  isArchive: boolean;
  onUpdate: (note: Note) => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}

function NoteCard({ note, dark, labels, viewMode, isTrash, isArchive, onUpdate, onDelete, onArchive, onRestore, onPermanentDelete }: NoteCardProps) {
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(note.title);
  const [editContent, setEditContent] = useState(note.content);
  const [showPalette, setShowPalette] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const bgC = getBgClass(note.color, dark);
  const borderC = getBorderClass(note.color, dark);
  const noteLabels = labels.filter(l => note.labelIds.includes(l.id));

  const closeEditing = useCallback(() => {
    if (editing) {
      onUpdate({ ...note, title: editTitle, content: editContent, updatedAt: Date.now() });
      setEditing(false);
    }
  }, [editing, editTitle, editContent, note, onUpdate]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        closeEditing();
        setShowPalette(false);
        setShowLabels(false);
        setShowMore(false);
        setShowImage(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [closeEditing]);

  const togglePin = () => onUpdate({ ...note, pinned: !note.pinned, updatedAt: Date.now() });
  const toggleLabel = (lid: string) => {
    const labelIds = note.labelIds.includes(lid) ? note.labelIds.filter(l => l !== lid) : [...note.labelIds, lid];
    onUpdate({ ...note, labelIds, updatedAt: Date.now() });
  };
  const setColor = (c: NoteColor) => { onUpdate({ ...note, color: c, updatedAt: Date.now() }); setShowPalette(false); };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { onUpdate({ ...note, imageUrl: ev.target?.result as string, updatedAt: Date.now() }); setShowImage(false); };
    reader.readAsDataURL(file);
  };

  return (
    <div
      ref={cardRef}
      className={cn(
        'relative rounded-xl border transition-all group cursor-pointer',
        bgC, borderC,
        hovered && !editing ? 'shadow-lg' : 'shadow-sm',
        viewMode === 'list' ? 'w-full' : ''
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); }}
      onClick={() => { if (!editing && !isTrash) { setEditing(true); setEditTitle(note.title); setEditContent(note.content); } }}
    >
      {/* Pin button */}
      {!isTrash && (
        <button
          className={cn(
            'absolute top-2 right-2 p-1.5 rounded-full transition-all z-10',
            dark ? 'hover:bg-white/10' : 'hover:bg-black/5',
            note.pinned ? 'opacity-100 text-amber-500' : 'opacity-0 group-hover:opacity-100',
            dark ? 'text-gray-300' : 'text-gray-600'
          )}
          onClick={e => { e.stopPropagation(); togglePin(); }}
          title={note.pinned ? 'Desfijar' : 'Fijar'}
        >
          <Pin size={15} fill={note.pinned ? 'currentColor' : 'none'} />
        </button>
      )}

      {/* Image */}
      {note.imageUrl && (
        <div className="relative">
          <img src={note.imageUrl} alt="nota" className="w-full rounded-t-xl object-cover max-h-48" />
          {editing && (
            <button
              className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5 text-white hover:bg-black/70"
              onClick={e => { e.stopPropagation(); onUpdate({ ...note, imageUrl: undefined, updatedAt: Date.now() }); }}
            ><X size={14} /></button>
          )}
        </div>
      )}

      <div className="p-3 pb-1">
        {/* Title */}
        {editing ? (
          <input
            autoFocus
            className={cn('w-full bg-transparent font-medium text-sm outline-none mb-1 pr-6', dark ? 'text-white placeholder:text-gray-500' : 'text-gray-800 placeholder:text-gray-400')}
            placeholder="Título"
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          note.title && <p className={cn('font-medium text-sm mb-1 pr-6', dark ? 'text-white' : 'text-gray-800')}>{note.title}</p>
        )}

        {/* Content */}
        {editing ? (
          <textarea
            className={cn('w-full bg-transparent text-sm outline-none resize-none', dark ? 'text-gray-200 placeholder:text-gray-500' : 'text-gray-700 placeholder:text-gray-400')}
            value={editContent}
            rows={4}
            onChange={e => setEditContent(e.target.value)}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          note.content && <p className={cn('text-sm whitespace-pre-wrap line-clamp-10', dark ? 'text-gray-300' : 'text-gray-700')}>{note.content}</p>
        )}

        {/* Labels */}
        {noteLabels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {noteLabels.map(lbl => (
              <span key={lbl.id} className={cn('text-xs rounded-full px-2 py-0.5 flex items-center gap-1', dark ? 'bg-white/10 text-gray-300' : 'bg-black/5 text-gray-600')}>
                {lbl.name}
                {editing && <X size={9} className="cursor-pointer" onClick={e => { e.stopPropagation(); toggleLabel(lbl.id); }} />}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Toolbar */}
      {!isTrash ? (
        <div className={cn('flex items-center gap-0.5 px-2 py-1 transition-opacity', hovered || editing ? 'opacity-100' : 'opacity-0')}>
          {/* Archive */}
          <button
            className={cn('p-1.5 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
            onClick={e => { e.stopPropagation(); onArchive(note.id); }}
            title={isArchive ? 'Desarchivar' : 'Archivar'}
          >{isArchive ? <ArchiveRestore size={15} /> : <Archive size={15} />}</button>

          {/* Color */}
          <div className="relative">
            <button
              className={cn('p-1.5 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
              onClick={e => { e.stopPropagation(); setShowPalette(p => !p); setShowLabels(false); setShowMore(false); setShowImage(false); }}
              title="Color"
            ><Palette size={15} /></button>
            {showPalette && (
              <div
                className={cn('absolute bottom-8 left-0 flex flex-wrap gap-1.5 p-2 rounded-xl shadow-xl border z-50 w-56', dark ? 'bg-[#2d2d2d] border-gray-600' : 'bg-white border-gray-200')}
                onClick={e => e.stopPropagation()}
              >
                {COLORS.map(c => (
                  <button
                    key={c.id}
                    className={cn('w-6 h-6 rounded-full transition-transform hover:scale-110', COLOR_SWATCH[c.id], note.color === c.id ? 'ring-2 ring-offset-1 ring-blue-500' : '')}
                    title={c.label}
                    onClick={() => setColor(c.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Image */}
          <div className="relative">
            <button
              className={cn('p-1.5 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
              onClick={e => { e.stopPropagation(); setShowImage(p => !p); setShowPalette(false); setShowLabels(false); setShowMore(false); }}
              title="Imagen"
            ><Image size={15} /></button>
            {showImage && (
              <div
                className={cn('absolute bottom-8 left-0 p-3 rounded-xl shadow-xl border z-50 w-64', dark ? 'bg-[#2d2d2d] border-gray-600 text-white' : 'bg-white border-gray-200 text-gray-800')}
                onClick={e => e.stopPropagation()}
              >
                <p className="text-xs font-medium mb-2">Agregar imagen</p>
                <input
                  type="text"
                  placeholder="URL de imagen..."
                  className={cn('w-full text-xs border rounded-lg px-2 py-1.5 outline-none mb-2', dark ? 'bg-[#3a3a3a] border-gray-600 text-white placeholder:text-gray-500' : 'bg-white border-gray-300 text-gray-800')}
                  onKeyDown={e => { if (e.key === 'Enter') { onUpdate({ ...note, imageUrl: (e.target as HTMLInputElement).value, updatedAt: Date.now() }); setShowImage(false); } }}
                />
                <button className="text-xs text-blue-500 hover:underline" onClick={() => fileInputRef.current?.click()}>O subir desde dispositivo</button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
              </div>
            )}
          </div>

          {/* Labels */}
          {labels.length > 0 && (
            <div className="relative">
              <button
                className={cn('p-1.5 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
                onClick={e => { e.stopPropagation(); setShowLabels(p => !p); setShowPalette(false); setShowMore(false); setShowImage(false); }}
                title="Etiquetas"
              ><Tag size={15} /></button>
              {showLabels && (
                <div
                  className={cn('absolute bottom-8 left-0 rounded-xl shadow-xl border z-50 w-48 py-1', dark ? 'bg-[#2d2d2d] border-gray-600' : 'bg-white border-gray-200')}
                  onClick={e => e.stopPropagation()}
                >
                  {labels.map(lbl => (
                    <button
                      key={lbl.id}
                      className={cn('flex items-center gap-2 w-full px-3 py-1.5 text-sm', dark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100')}
                      onClick={() => toggleLabel(lbl.id)}
                    >
                      <span className={cn('w-4 h-4 rounded border flex items-center justify-center flex-shrink-0', note.labelIds.includes(lbl.id) ? 'bg-blue-500 border-blue-500' : dark ? 'border-gray-500' : 'border-gray-400')}>
                        {note.labelIds.includes(lbl.id) && <Check size={10} className="text-white" />}
                      </span>
                      {lbl.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* More */}
          <div className="relative">
            <button
              className={cn('p-1.5 rounded-full transition-colors', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
              onClick={e => { e.stopPropagation(); setShowMore(p => !p); setShowPalette(false); setShowLabels(false); setShowImage(false); }}
              title="Más opciones"
            ><MoreVertical size={15} /></button>
            {showMore && (
              <div
                className={cn('absolute bottom-8 right-0 rounded-xl shadow-xl border z-50 w-44 py-1', dark ? 'bg-[#2d2d2d] border-gray-600' : 'bg-white border-gray-200')}
                onClick={e => e.stopPropagation()}
              >
                <button
                  className={cn('flex items-center gap-2 w-full px-3 py-2 text-sm', dark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100')}
                  onClick={() => { onDelete(note.id); setShowMore(false); }}
                >
                  <Trash2 size={14} /> Eliminar nota
                </button>
              </div>
            )}
          </div>

          {/* Editing: save */}
          {editing && (
            <button
              className={cn('ml-auto text-sm px-3 py-1 rounded-lg font-medium', dark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-black/5 text-gray-600')}
              onClick={e => { e.stopPropagation(); closeEditing(); }}
            >Listo</button>
          )}
        </div>
      ) : (
        /* Trash toolbar */
        <div className={cn('flex items-center gap-0.5 px-2 py-1 transition-opacity', hovered ? 'opacity-100' : 'opacity-0')}>
          <button
            className={cn('p-1.5 rounded-full transition-colors flex items-center gap-1 text-xs', dark ? 'text-gray-400 hover:bg-white/10' : 'text-gray-500 hover:bg-black/5')}
            onClick={e => { e.stopPropagation(); onRestore(note.id); }}
            title="Restaurar"
          ><RefreshCcw size={14} /> Restaurar</button>
          <button
            className={cn('p-1.5 rounded-full transition-colors flex items-center gap-1 text-xs', dark ? 'text-red-400 hover:bg-white/10' : 'text-red-500 hover:bg-red-50')}
            onClick={e => { e.stopPropagation(); onPermanentDelete(note.id); }}
            title="Eliminar definitivamente"
          ><Trash2 size={14} /> Eliminar</button>
        </div>
      )}
    </div>
  );
}

// ─── LabelManager component ───────────────────────────────────────────────────
interface LabelManagerProps {
  dark: boolean;
  labels: Label[];
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function LabelManager({ dark, labels, onAdd, onRename, onDelete, onClose }: LabelManagerProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className={cn('rounded-2xl shadow-2xl w-96 max-h-[80vh] flex flex-col', dark ? 'bg-[#2d2d2d] text-white' : 'bg-white text-gray-800')}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/20">
          <h2 className="text-lg font-medium">Editar etiquetas</h2>
          <button onClick={onClose} className={cn('p-1.5 rounded-full', dark ? 'hover:bg-white/10' : 'hover:bg-black/5')}><X size={18} /></button>
        </div>
        {/* Add new */}
        <div className={cn('flex items-center gap-2 px-4 py-3 border-b', dark ? 'border-gray-600' : 'border-gray-200')}>
          <Plus size={18} className="text-gray-400" />
          <input
            className="flex-1 bg-transparent text-sm outline-none"
            placeholder="Crear etiqueta"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && newName.trim()) { onAdd(newName.trim()); setNewName(''); } }}
          />
          {newName.trim() && (
            <button className="text-blue-500 text-sm font-medium" onClick={() => { onAdd(newName.trim()); setNewName(''); }}>
              <Check size={18} />
            </button>
          )}
        </div>
        {/* List */}
        <div className="overflow-y-auto flex-1">
          {labels.map(lbl => (
            <div key={lbl.id} className={cn('flex items-center gap-2 px-4 py-2.5 group', dark ? 'hover:bg-white/5' : 'hover:bg-gray-50')}>
              {editingId === lbl.id ? (
                <>
                  <Pencil size={16} className="text-gray-400 flex-shrink-0" />
                  <input
                    autoFocus
                    className="flex-1 bg-transparent text-sm outline-none"
                    value={editingName}
                    onChange={e => setEditingName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { onRename(lbl.id, editingName.trim()); setEditingId(null); } if (e.key === 'Escape') setEditingId(null); }}
                  />
                  <button onClick={() => { onRename(lbl.id, editingName.trim()); setEditingId(null); }}><Check size={16} className="text-blue-500" /></button>
                  <button onClick={() => setEditingId(null)}><X size={16} className="text-gray-400" /></button>
                </>
              ) : (
                <>
                  <Tag size={16} className="text-gray-400 flex-shrink-0" />
                  <span className="flex-1 text-sm">{lbl.name}</span>
                  <button className="opacity-0 group-hover:opacity-100 p-1 rounded" onClick={() => { setEditingId(lbl.id); setEditingName(lbl.name); }}>
                    <Pencil size={14} className="text-gray-400" />
                  </button>
                  <button className="opacity-0 group-hover:opacity-100 p-1 rounded" onClick={() => onDelete(lbl.id)}>
                    <Trash2 size={14} className="text-red-400" />
                  </button>
                </>
              )}
            </div>
          ))}
          {labels.length === 0 && (
            <p className={cn('text-sm text-center py-8', dark ? 'text-gray-500' : 'text-gray-400')}>Sin etiquetas</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [activeSection, setActiveSection] = useState<ActiveSection>('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showLabelManager, setShowLabelManager] = useState(false);
  const [loading, setLoading] = useState(true);

  // ── Load from IndexedDB ──
  useEffect(() => {
    async function load() {
      const [ns, ls] = await Promise.all([db.getAllNotes(), db.getAllLabels()]);
      setNotes(ns.sort((a, b) => b.updatedAt - a.updatedAt));
      setLabels(ls.sort((a, b) => a.name.localeCompare(b.name)));
      setLoading(false);
    }
    load();
  }, []);

  // ── Dark mode on html ──
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // ── Derived data ──
  const activeLabel = activeSection.startsWith('label:') ? activeSection.slice(6) : null;

  const filteredNotes = notes.filter(n => {
    if (activeSection === 'trash') return n.deleted;
    if (activeSection === 'archive') return n.archived && !n.deleted;
    if (activeLabel) return !n.deleted && !n.archived && n.labelIds.includes(activeLabel);
    // notes section
    if (!n.deleted && !n.archived) {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchContent = n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
        const matchLabel = labels.filter(l => n.labelIds.includes(l.id)).some(l => l.name.toLowerCase().includes(q));
        return matchContent || matchLabel;
      }
      return true;
    }
    return false;
  });

  const pinnedNotes = filteredNotes.filter(n => n.pinned && !n.deleted && !n.archived && activeSection === 'notes' && !activeLabel);
  const unpinnedNotes = filteredNotes.filter(n => !n.pinned || n.deleted || n.archived || activeSection !== 'notes' || !!activeLabel);

  // ── Handlers ──
  const handleCreateNote = async (data: Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'archived' | 'deleted'>) => {
    const note: Note = { ...data, id: uuidv4(), createdAt: Date.now(), updatedAt: Date.now(), archived: false, deleted: false };
    await db.saveNote(note);
    setNotes(prev => [note, ...prev]);
  };

  const handleUpdateNote = async (updated: Note) => {
    await db.saveNote(updated);
    setNotes(prev => prev.map(n => n.id === updated.id ? updated : n));
  };

  const handleDeleteNote = async (id: string) => {
    // Move to trash
    const note = notes.find(n => n.id === id);
    if (!note) return;
    const updated = { ...note, deleted: true, updatedAt: Date.now() };
    await db.saveNote(updated);
    setNotes(prev => prev.map(n => n.id === id ? updated : n));
  };

  const handlePermanentDelete = async (id: string) => {
    await db.deleteNote(id);
    setNotes(prev => prev.filter(n => n.id !== id));
  };

  const handleArchiveNote = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    const updated = { ...note, archived: !note.archived, updatedAt: Date.now() };
    await db.saveNote(updated);
    setNotes(prev => prev.map(n => n.id === id ? updated : n));
  };

  const handleRestoreNote = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    const updated = { ...note, deleted: false, archived: false, updatedAt: Date.now() };
    await db.saveNote(updated);
    setNotes(prev => prev.map(n => n.id === id ? updated : n));
  };

  const handleAddLabel = async (name: string) => {
    if (labels.find(l => l.name.toLowerCase() === name.toLowerCase())) return;
    const label: Label = { id: uuidv4(), name, createdAt: Date.now() };
    await db.saveLabel(label);
    setLabels(prev => [...prev, label].sort((a, b) => a.name.localeCompare(b.name)));
  };

  const handleRenameLabel = async (id: string, name: string) => {
    if (!name.trim()) return;
    const label = labels.find(l => l.id === id);
    if (!label) return;
    const updated = { ...label, name };
    await db.saveLabel(updated);
    setLabels(prev => prev.map(l => l.id === id ? updated : l).sort((a, b) => a.name.localeCompare(b.name)));
  };

  const handleDeleteLabel = async (id: string) => {
    await db.deleteLabel(id);
    setLabels(prev => prev.filter(l => l.id !== id));
    // Remove from notes
    const affectedNotes = notes.filter(n => n.labelIds.includes(id));
    for (const n of affectedNotes) {
      const updated = { ...n, labelIds: n.labelIds.filter(l => l !== id) };
      await db.saveNote(updated);
    }
    setNotes(prev => prev.map(n => n.labelIds.includes(id) ? { ...n, labelIds: n.labelIds.filter(l => l !== id) } : n));
  };

  // ── Styles ──
  const appBg = dark ? 'bg-[#1a1a1a] text-white' : 'bg-[#f8f9fa] text-gray-800';
  const sidebarBg = dark ? 'bg-[#1a1a1a]' : 'bg-[#f8f9fa]';
  const headerBg = dark ? 'bg-[#202124] border-gray-700' : 'bg-white border-gray-200';



  if (loading) {
    return (
      <div className={cn('min-h-screen flex items-center justify-center', dark ? 'bg-[#1a1a1a]' : 'bg-[#f8f9fa]')}>
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className={dark ? 'text-gray-400' : 'text-gray-500'}>Cargando notas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('min-h-screen flex flex-col', appBg)}>
      {/* ── Header ── */}
      <header className={cn('fixed top-0 left-0 right-0 z-30 flex items-center gap-2 px-4 py-2 border-b h-14', headerBg)}>
        <button
          className={cn('p-2 rounded-full transition-colors', dark ? 'hover:bg-white/10' : 'hover:bg-black/5')}
          onClick={() => setSidebarOpen(o => !o)}
        ><Menu size={20} /></button>

        {/* Logo */}
        <div className="flex items-center gap-2 mr-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-400 flex items-center justify-center shadow-sm">
            <Edit3 size={16} className="text-white" />
          </div>
          <span className="font-medium text-base hidden sm:block">Keep Notes</span>
        </div>

        {/* Search */}
        <div className={cn('flex-1 max-w-2xl mx-auto flex items-center gap-2 rounded-full px-4 py-2 transition-all', dark ? 'bg-[#2d2d2d] hover:bg-[#3a3a3a] focus-within:bg-[#3a3a3a]' : 'bg-[#f1f3f4] hover:bg-[#e8eaed] focus-within:bg-white focus-within:shadow-md')}>
          <Search size={18} className={dark ? 'text-gray-400' : 'text-gray-500'} />
          <input
            className={cn('flex-1 bg-transparent text-sm outline-none', dark ? 'text-white placeholder:text-gray-500' : 'text-gray-800 placeholder:text-gray-500')}
            placeholder="Buscar notas, títulos o etiquetas..."
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setActiveSection('notes'); }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')}><X size={16} className={dark ? 'text-gray-400' : 'text-gray-500'} /></button>
          )}
        </div>

        <div className="flex items-center gap-1 ml-2">
          {/* View toggle */}
          <button
            className={cn('p-2 rounded-full transition-colors', dark ? 'hover:bg-white/10' : 'hover:bg-black/5')}
            onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
            title={viewMode === 'grid' ? 'Vista de lista' : 'Vista de cuadrícula'}
          >
            {viewMode === 'grid' ? <List size={20} /> : <Grid3X3 size={20} />}
          </button>
          {/* Dark mode toggle */}
          <button
            className={cn('p-2 rounded-full transition-colors', dark ? 'hover:bg-white/10' : 'hover:bg-black/5')}
            onClick={() => setDark(d => !d)}
            title={dark ? 'Modo claro' : 'Modo oscuro'}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      <div className="flex flex-1 pt-14">
        {/* ── Sidebar ── */}
        <aside className={cn(
          'fixed left-0 top-14 bottom-0 z-20 transition-all duration-200 overflow-y-auto',
          sidebarBg,
          sidebarOpen ? 'w-56' : 'w-14'
        )}>
          <nav className="py-2">
            {/* Notes */}
            <SidebarItem
              icon={<Edit3 size={18} />}
              label="Notas"
              active={activeSection === 'notes'}
              dark={dark}
              collapsed={!sidebarOpen}
              onClick={() => { setActiveSection('notes'); setSearchQuery(''); }}
            />
            {/* Labels */}
            {labels.map(lbl => (
              <SidebarItem
                key={lbl.id}
                icon={<Tag size={18} />}
                label={lbl.name}
                active={activeSection === `label:${lbl.id}`}
                dark={dark}
                collapsed={!sidebarOpen}
                onClick={() => { setActiveSection(`label:${lbl.id}` as ActiveSection); setSearchQuery(''); }}
              />
            ))}
            {/* Archive */}
            <SidebarItem
              icon={<Archive size={18} />}
              label="Archivo"
              active={activeSection === 'archive'}
              dark={dark}
              collapsed={!sidebarOpen}
              onClick={() => { setActiveSection('archive'); setSearchQuery(''); }}
            />
            {/* Trash */}
            <SidebarItem
              icon={<Trash2 size={18} />}
              label="Papelera"
              active={activeSection === 'trash'}
              dark={dark}
              collapsed={!sidebarOpen}
              onClick={() => { setActiveSection('trash'); setSearchQuery(''); }}
            />
            {/* Manage labels */}
            <SidebarItem
              icon={<Pencil size={18} />}
              label="Editar etiquetas"
              active={false}
              dark={dark}
              collapsed={!sidebarOpen}
              onClick={() => setShowLabelManager(true)}
            />
          </nav>
        </aside>

        {/* ── Main content ── */}
        <main className={cn('flex-1 transition-all duration-200 px-4 py-6', sidebarOpen ? 'ml-56' : 'ml-14')}>
          {/* Section title */}
          <div className="max-w-5xl mx-auto">
            {searchQuery ? (
              <p className={cn('text-xs font-semibold uppercase tracking-widest mb-4', dark ? 'text-gray-500' : 'text-gray-400')}>
                Resultados de "{searchQuery}"
              </p>
            ) : null}

            {/* Create Note (only in notes section and label sections) */}
            {(activeSection === 'notes' || !!activeLabel) && !searchQuery && (
              <CreateNote dark={dark} labels={labels} onSave={handleCreateNote} />
            )}

            {/* Trash warning */}
            {activeSection === 'trash' && (
              <div className={cn('text-center text-sm mb-6 py-2 px-4 rounded-lg', dark ? 'bg-yellow-900/30 text-yellow-300' : 'bg-yellow-50 text-yellow-700')}>
                Las notas en la papelera se eliminan definitivamente después de 7 días.
              </div>
            )}

            {/* Pinned notes */}
            {pinnedNotes.length > 0 && (
              <div className="mb-6">
                <p className={cn('text-xs font-semibold uppercase tracking-widest mb-3', dark ? 'text-gray-500' : 'text-gray-400')}>Fijadas</p>
                <NotesGrid notes={pinnedNotes} dark={dark} labels={labels} viewMode={viewMode} isTrash={false} isArchive={false} onUpdate={handleUpdateNote} onDelete={handleDeleteNote} onArchive={handleArchiveNote} onRestore={handleRestoreNote} onPermanentDelete={handlePermanentDelete} />
              </div>
            )}

            {/* Other notes */}
            {pinnedNotes.length > 0 && unpinnedNotes.length > 0 && (
              <p className={cn('text-xs font-semibold uppercase tracking-widest mb-3', dark ? 'text-gray-500' : 'text-gray-400')}>Otras</p>
            )}
            {unpinnedNotes.length > 0 ? (
              <NotesGrid
                notes={unpinnedNotes}
                dark={dark}
                labels={labels}
                viewMode={viewMode}
                isTrash={activeSection === 'trash'}
                isArchive={activeSection === 'archive'}
                onUpdate={handleUpdateNote}
                onDelete={handleDeleteNote}
                onArchive={handleArchiveNote}
                onRestore={handleRestoreNote}
                onPermanentDelete={handlePermanentDelete}
              />
            ) : (
              filteredNotes.length === 0 && (
                <EmptyState section={activeSection} dark={dark} searchQuery={searchQuery} />
              )
            )}
          </div>
        </main>
      </div>

      {/* Label Manager Modal */}
      {showLabelManager && (
        <LabelManager
          dark={dark}
          labels={labels}
          onAdd={handleAddLabel}
          onRename={handleRenameLabel}
          onDelete={handleDeleteLabel}
          onClose={() => setShowLabelManager(false)}
        />
      )}
    </div>
  );
}

// ─── NotesGrid ────────────────────────────────────────────────────────────────
function NotesGrid({ notes, dark, labels, viewMode, isTrash, isArchive, onUpdate, onDelete, onArchive, onRestore, onPermanentDelete }: {
  notes: Note[];
  dark: boolean;
  labels: Label[];
  viewMode: ViewMode;
  isTrash: boolean;
  isArchive: boolean;
  onUpdate: (n: Note) => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}) {
  return (
    <div className={cn(
      viewMode === 'grid'
        ? 'columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-3 space-y-0'
        : 'flex flex-col gap-3 max-w-xl mx-auto'
    )}>
      {notes.map(note => (
        <div key={note.id} className={viewMode === 'grid' ? 'break-inside-avoid mb-3' : ''}>
          <NoteCard
            note={note}
            dark={dark}
            labels={labels}
            viewMode={viewMode}
            isTrash={isTrash}
            isArchive={isArchive}
            onUpdate={onUpdate}
            onDelete={onDelete}
            onArchive={onArchive}
            onRestore={onRestore}
            onPermanentDelete={onPermanentDelete}
          />
        </div>
      ))}
    </div>
  );
}

// ─── SidebarItem ─────────────────────────────────────────────────────────────
function SidebarItem({ icon, label, active, dark, collapsed, onClick }: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  dark: boolean;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        'flex items-center gap-3 w-full text-sm font-medium transition-colors rounded-r-full pr-4 pl-3 py-2.5 my-0.5',
        active
          ? dark ? 'bg-yellow-900/40 text-yellow-300' : 'bg-yellow-100 text-yellow-700'
          : dark ? 'text-gray-300 hover:bg-white/10' : 'text-gray-700 hover:bg-black/5'
      )}
      onClick={onClick}
      title={collapsed ? label : undefined}
    >
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
function EmptyState({ section, dark, searchQuery }: { section: ActiveSection; dark: boolean; searchQuery: string }) {
  const isLabel = section.startsWith('label:');
  const icon = section === 'archive' ? <Archive size={72} strokeWidth={1} /> :
               section === 'trash' ? <Trash2 size={72} strokeWidth={1} /> :
               isLabel ? <Tag size={72} strokeWidth={1} /> :
               searchQuery ? <Search size={72} strokeWidth={1} /> :
               <Edit3 size={72} strokeWidth={1} />;
  const title = section === 'archive' ? 'Tus notas archivadas aparecen aquí' :
                section === 'trash' ? 'No hay notas en la papelera' :
                isLabel ? 'Ninguna nota con esta etiqueta' :
                searchQuery ? 'No se encontraron resultados' :
                'Las notas que crees aparecen aquí';

  return (
    <div className={cn('flex flex-col items-center justify-center py-24 gap-4', dark ? 'text-gray-600' : 'text-gray-300')}>
      {icon}
      <p className={cn('text-base', dark ? 'text-gray-500' : 'text-gray-400')}>{title}</p>
    </div>
  );
}
