import React, { useState, useRef } from 'react';
import { Plus, Trash2, FileText, Upload, BookOpen, AlertCircle, Play, Check } from 'lucide-react';
import { FrontendCustomWordList, FrontendCustomWordItem } from '../utils/authService';
import { playClickSound, playSparkleSound } from '../utils/audio';

interface CustomWordListsProps {
  isLoggedIn: boolean;
  username: string;
  customWordLists: FrontendCustomWordList[];
  onSaveList: (list: Omit<FrontendCustomWordList, 'id'> & { id?: string }) => Promise<void>;
  onDeleteList: (id: string) => Promise<void>;
  onPlayList?: (list: FrontendCustomWordList) => void;
}

export default function CustomWordLists({
  isLoggedIn,
  username,
  customWordLists,
  onSaveList,
  onDeleteList,
  onPlayList
}: CustomWordListsProps) {
  const [listName, setListName] = useState('');
  const [listDesc, setListDesc] = useState('');
  
  // Words currently being drafted for the new list
  const [draftWords, setDraftWords] = useState<FrontendCustomWordItem[]>([]);
  
  // Manual word input form
  const [newWord, setNewWord] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newHint, setNewHint] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add a word manually to the draft
  const handleAddWordDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const wordVal = newWord.trim().toUpperCase();
    if (!wordVal) {
      setErrorMsg('Word cannot be empty.');
      return;
    }
    if (!/^[A-Z\s\-]+$/.test(wordVal)) {
      setErrorMsg('Word must contain only alphabets, spaces, or hyphens.');
      return;
    }

    const item: FrontendCustomWordItem = {
      word: wordVal,
      category: newCategory.trim() || listName || 'Custom List',
      hint: newHint.trim() || 'No hint provided!'
    };

    setDraftWords(prev => [...prev, item]);
    setNewWord('');
    setNewHint('');
    playClickSound();
  };

  // Remove a word from the draft list
  const handleRemoveWordDraft = (index: number) => {
    setDraftWords(prev => prev.filter((_, i) => i !== index));
    playClickSound();
  };

  // File Uploader Parser for importing words
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const lines = text.split(/\r?\n/);
        const importedItems: FrontendCustomWordItem[] = [];

        lines.forEach(line => {
          const cleanLine = line.trim();
          if (!cleanLine) return; // skip empty lines

          // Try parsing. Support both comma-separated "WORD, CATEGORY, HINT" and single lines "WORD"
          const parts = cleanLine.split(',');
          const word = parts[0].trim().toUpperCase();
          if (!word || !/^[A-Z\s\-]+$/.test(word)) return; // skip invalid formats

          const category = parts[1]?.trim() || listName || 'Imported';
          const hint = parts[2]?.trim() || 'No hint provided!';

          importedItems.push({ word, category, hint });
        });

        if (importedItems.length === 0) {
          setErrorMsg('No valid words found in file. Format should be: "WORD" or "WORD, CATEGORY, HINT" on each line.');
          return;
        }

        setDraftWords(prev => [...prev, ...importedItems]);
        setSuccessMsg(`Successfully imported ${importedItems.length} words from file!`);
        playSparkleSound();
      } catch (err) {
        setErrorMsg('Error reading text file.');
      }
    };
    reader.readAsText(file);
  };

  // Save list
  const handleSaveFullList = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = listName.trim();
    if (!cleanName) {
      setErrorMsg('List name is required.');
      return;
    }

    if (draftWords.length === 0) {
      setErrorMsg('Add or import at least 1 word to create a list.');
      return;
    }

    try {
      await onSaveList({
        name: cleanName,
        description: listDesc.trim(),
        words: draftWords
      });

      setSuccessMsg(`"${cleanName}" word list saved successfully!`);
      setListName('');
      setListDesc('');
      setDraftWords([]);
      playSparkleSound();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save word list.');
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left">
      
      {/* EXPLANATION ALERTER */}
      {!isLoggedIn && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3 flex gap-2.5 items-start">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800 font-semibold leading-relaxed">
            <strong>Guest Alert:</strong> You are currently using Guest mode. Your custom word lists will be saved to your browser's local storage only. Log in or Sign Up to save lists server-side!
          </div>
        </div>
      )}

      {/* VIEW ACTIVE LISTS */}
      <div>
        <h3 className="font-black text-sm uppercase text-gray-400 tracking-wider mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#006699]" />
          My Custom Word Lists ({customWordLists.length})
        </h3>
        
        {customWordLists.length === 0 ? (
          <div className="text-center p-6 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl text-xs text-gray-500 font-bold">
            You don't have any custom word lists yet. Create your first list below!
          </div>
        ) : (
          <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
            {customWordLists.map((list) => (
              <div 
                key={list.id} 
                className="bg-white border-2 border-[#121212] rounded-xl p-3.5 shadow-[2px_2px_0px_#121212] flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <h4 className="font-black text-sm text-[#121212] truncate">{list.name}</h4>
                  <p className="text-xs text-gray-500 font-medium truncate mt-0.5">{list.description || 'No description provided'}</p>
                  <span className="inline-block mt-2 px-2 py-0.5 bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-black uppercase rounded-md">
                    {list.words.length} Words
                  </span>
                </div>

                <div className="flex gap-2 shrink-0">
                  {onPlayList && (
                    <button
                      onClick={() => onPlayList(list)}
                      className="p-2 bg-green-500 hover:bg-green-600 text-white border border-[#121212] rounded-lg shadow-[1px_1px_0px_#121212] active:translate-y-[1px] transition-all cursor-pointer"
                      title="Play classic game with this wordlist"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  )}
                  <button
                    onClick={() => { playClickSound(); onDeleteList(list.id); }}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-300 rounded-lg hover:border-red-400 cursor-pointer"
                    title="Delete Wordlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE NEW LIST FORM */}
      <div className="border-t-2 border-gray-100 pt-5">
        <h3 className="font-black text-sm uppercase text-[#121212] tracking-wider mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-green-600" />
          Create Custom Word List
        </h3>

        {errorMsg && (
          <div className="mb-4 p-2.5 bg-red-50 border border-red-300 text-red-800 rounded-lg text-xs font-bold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-2.5 bg-green-50 border border-green-300 text-green-800 rounded-lg text-xs font-bold animate-pulse">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSaveFullList} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-gray-400 uppercase">List Name *</label>
              <input
                type="text"
                placeholder="E.G. Tech Terms"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 font-bold text-xs focus:outline-none focus:border-[#ff3a3a]"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-gray-400 uppercase">Description</label>
              <input
                type="text"
                placeholder="Web & Server engineering terms"
                value={listDesc}
                onChange={(e) => setListDesc(e.target.value)}
                className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 font-bold text-xs focus:outline-none focus:border-[#ff3a3a]"
              />
            </div>
          </div>

          {/* DRAG / IMPORT FROM TEXT FILE SECTION */}
          <div className="p-4 bg-sky-50/50 border-2 border-dashed border-[#006699]/30 rounded-xl flex flex-col items-center gap-3 text-center">
            <FileText className="w-8 h-8 text-[#006699] opacity-70" />
            <div>
              <div className="font-black text-xs text-[#121212]">Import Words from TXT File</div>
              <div className="text-[10px] text-gray-500 font-bold mt-1">
                Upload a plain text file (.txt). Each line should contain either a word like <code className="bg-white px-1 border">DATABASE</code> or formatted as <code className="bg-white px-1 border">WORD, CATEGORY, HINT</code>.
              </div>
            </div>
            
            <input
              type="file"
              accept=".txt"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 bg-white hover:bg-gray-50 text-[#006699] font-black text-[10px] uppercase rounded-lg border border-[#006699]/40 flex gap-1 items-center shadow-[1px_1px_0px_#006699] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Choose text file
            </button>
          </div>

          {/* ADD WORD MANUALLY SUB-FORM */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5">
            <h4 className="font-black text-[11px] text-[#121212] uppercase tracking-wider mb-2">Or Add Words Manually:</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
              <div className="flex flex-col gap-1 text-left">
                <label className="text-[9px] font-black text-gray-400 uppercase">Word *</label>
                <input
                  type="text"
                  placeholder="E.G. HOVERCRAFT"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  className="bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 font-bold text-xs uppercase"
                />
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="text-[9px] font-black text-gray-400 uppercase">Hint</label>
                <input
                  type="text"
                  placeholder="E.G. Glides on water & land"
                  value={newHint}
                  onChange={(e) => setNewHint(e.target.value)}
                  className="bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 font-bold text-xs"
                />
              </div>

              <button
                type="button"
                onClick={handleAddWordDraft}
                className="py-2 bg-[#ffeb3b] hover:bg-[#ffe100] text-[#121212] border border-[#121212] rounded-lg font-black text-xs uppercase shadow-[1.5px_1.5px_0px_#121212] active:translate-y-[1px] transition-all cursor-pointer"
              >
                + Add to List
              </button>
            </div>
          </div>

          {/* DRAFTED WORDS TABLE */}
          {draftWords.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-3">
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-[10px] font-black uppercase text-gray-400">Words in Draft ({draftWords.length})</span>
                <button
                  type="button"
                  onClick={() => setDraftWords([])}
                  className="text-[9px] font-black text-red-600 uppercase tracking-wider hover:underline"
                >
                  Clear Draft
                </button>
              </div>

              <div className="max-h-[160px] overflow-y-auto border border-gray-100 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-100 sticky top-0">
                    <tr>
                      <th className="p-2 font-black uppercase text-[9px] text-gray-400">Word</th>
                      <th className="p-2 font-black uppercase text-[9px] text-gray-400">Hint</th>
                      <th className="p-2 font-black text-right uppercase text-[9px] text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {draftWords.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="p-2 font-black text-[#121212]">{item.word}</td>
                        <td className="p-2 text-gray-500 font-medium truncate max-w-[150px]">{item.hint}</td>
                        <td className="p-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveWordDraft(idx)}
                            className="text-red-600 hover:text-red-800 font-semibold"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-[#ff3a3a] to-[#ff3385] hover:opacity-90 text-white font-black text-sm uppercase rounded-xl border-2 border-[#121212] shadow-[3px_3px_0px_#121212] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
          >
            💾 Save Full Word List ({draftWords.length} words)
          </button>

        </form>
      </div>

    </div>
  );
}
