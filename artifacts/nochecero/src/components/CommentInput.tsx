import React, { useState, useRef, useCallback } from "react";
import { Camera, Send, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { searchUsersByName, newCommentId } from "@/lib/firestore";
import { uploadCommentPhoto } from "@/lib/storage";

interface MentionSuggestion {
  id: string;
  displayName: string;
  rank: string;
}

interface CommentInputProps {
  reportId: string;
  zone?: string;
  placeholder?: string;
  onSubmit: (text: string, photoUrl: string | null, mentions: string[], commentId: string) => Promise<void>;
  disabled?: boolean;
  autoFocus?: boolean;
  onCancel?: () => void;
  maxChars?: number;
}

export function CommentInput({
  reportId,
  zone,
  placeholder = "Escribe un comentario...",
  onSubmit,
  disabled = false,
  autoFocus = false,
  onCancel,
  maxChars = 500,
}: CommentInputProps) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<MentionSuggestion[]>([]);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIds, setMentionIds] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const handleTextChange = useCallback(async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length > maxChars) return;
    setText(val);

    const cursor = e.target.selectionStart ?? val.length;
    const before = val.slice(0, cursor);
    const match = before.match(/@(\w{2,})$/);
    if (match) {
      setMentionQuery(match[1]);
      const results = await searchUsersByName(match[1], zone);
      setSuggestions(results);
    } else {
      setMentionQuery(null);
      setSuggestions([]);
    }
  }, [maxChars, zone]);

  const applyMention = (suggestion: MentionSuggestion) => {
    if (!textRef.current) return;
    const cursor = textRef.current.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const after = text.slice(cursor);
    const replaced = before.replace(/@\w+$/, `@${suggestion.displayName} `);
    setText(replaced + after);
    setMentionIds((prev) => [...new Set([...prev, suggestion.id])]);
    setSuggestions([]);
    setMentionQuery(null);
    setTimeout(() => textRef.current?.focus(), 0);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!text.trim() && !photo) return;
    setSubmitting(true);
    try {
      const commentId = newCommentId(reportId);
      let photoUrl: string | null = null;
      if (photo) {
        setUploading(true);
        photoUrl = await uploadCommentPhoto(photo, reportId, commentId);
        setUploading(false);
      }
      await onSubmit(text.trim(), photoUrl, mentionIds, commentId);
      setText("");
      removePhoto();
      setMentionIds([]);
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  const isLoading = submitting || uploading;
  const canSubmit = (text.trim().length > 0 || photo !== null) && !isLoading && !disabled;

  return (
    <div className="flex flex-col gap-2" data-testid="comment-input-container">
      {/* Photo preview */}
      {photoPreview && (
        <div className="relative inline-block w-24">
          <img src={photoPreview} alt="" className="h-16 w-24 object-cover rounded-md border border-border" />
          <button
            type="button"
            onClick={removePhoto}
            className="absolute -top-1.5 -right-1.5 bg-black/70 rounded-full p-0.5 text-white hover:bg-black"
            data-testid="button-remove-comment-photo"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Mention suggestions */}
      {suggestions.length > 0 && mentionQuery !== null && (
        <div className="border border-border rounded-md bg-card shadow-lg overflow-hidden" data-testid="mention-suggestions">
          {suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 flex items-center gap-2"
              onMouseDown={(e) => { e.preventDefault(); applyMention(s); }}
              data-testid={`suggestion-${s.id}`}
            >
              <span className="font-medium">@{s.displayName}</span>
              <span className="text-xs text-muted-foreground">{s.rank}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2 items-start">
        <Textarea
          ref={textRef}
          value={text}
          onChange={handleTextChange}
          placeholder={placeholder}
          rows={2}
          disabled={isLoading || disabled}
          autoFocus={autoFocus}
          className="flex-1 resize-none text-sm bg-card/60 border-border"
          data-testid="textarea-comment"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void handleSubmit();
            }
          }}
        />
        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-8 w-8 flex-shrink-0"
            onClick={() => fileRef.current?.click()}
            disabled={isLoading || disabled}
            title="Adjuntar foto"
            data-testid="button-comment-photo"
          >
            <Camera className="w-3.5 h-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            className="h-8 w-8 bg-primary hover:bg-primary/90 flex-shrink-0"
            onClick={handleSubmit}
            disabled={!canSubmit}
            title="Enviar (Ctrl+Enter)"
            data-testid="button-comment-submit"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-xs ${text.length > maxChars * 0.9 ? "text-yellow-400" : "text-muted-foreground/50"}`}>
          {text.length}/{maxChars}
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-muted-foreground hover:text-foreground"
            data-testid="button-cancel-reply"
          >
            Cancelar
          </button>
        )}
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
    </div>
  );
}
