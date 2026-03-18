import { useState } from "react";
import {
  ArrowLeft, Edit, Trash2, ThumbsUp, ThumbsDown, Eye, Video,
  ChevronDown, ChevronRight, MessageSquare, Send, BookOpen, Tag
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
  articleId: string;
  onBack: () => void;
  onEdit: (article: any) => void;
}

export default function KBArticleDetail({ articleId, onBack, onEdit }: Props) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [comment, setComment] = useState("");

  const { data: article, isLoading } = useQuery({
    queryKey: ["knowledge-article", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_articles")
        .select("*")
        .eq("id", articleId)
        .single();
      if (error) throw error;
      // Increment views
      supabase.from("knowledge_articles").update({ views: (data.views || 0) + 1 }).eq("id", articleId).then();
      return data;
    },
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", user!.id).single();
      return data;
    },
    enabled: !!user,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["knowledge-comments", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_comments")
        .select("*")
        .eq("article_id", articleId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const likeMutation = useMutation({
    mutationFn: async (type: "like" | "dislike") => {
      const field = type === "like" ? "helpful_count" : "dislike_count";
      const current = type === "like" ? (article?.helpful_count || 0) : (article?.dislike_count || 0);
      const { error } = await supabase
        .from("knowledge_articles")
        .update({ [field]: current + 1 })
        .eq("id", articleId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-article", articleId] });
      queryClient.invalidateQueries({ queryKey: ["knowledge-articles"] });
    },
  });

  const addComment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("knowledge_comments").insert({
        article_id: articleId,
        user_id: user?.id || null,
        author_name: profile?.full_name || "Anonymous",
        content: comment,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-comments", articleId] });
      setComment("");
      toast.success("Comment added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteArticle = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("knowledge_articles").delete().eq("id", articleId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-articles"] });
      toast.success("Article deleted");
      onBack();
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from("knowledge_comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-comments", articleId] });
      toast.success("Comment deleted");
    },
  });

  if (isLoading || !article) {
    return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading article...</div>;
  }

  const faqs = (article.faqs as any[]) || [];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Top bar */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Knowledge Base
        </button>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => onEdit(article)} className="gap-1.5">
          <Edit size={14} /> Edit
        </Button>
        <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1.5">
          <Trash2 size={14} /> Delete
        </Button>
      </div>

      {/* Article header */}
      <div className="bg-card rounded-lg border p-6 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="status-badge status-open">{article.category}</span>
          {(article.asset_types as string[] || []).map((at: string) => (
            <span key={at} className="px-2 py-0.5 text-[10px] bg-primary/10 text-primary rounded-full font-medium">{at}</span>
          ))}
          {(article.service_types as string[] || []).map((st: string) => (
            <span key={st} className="px-2 py-0.5 text-[10px] bg-muted text-muted-foreground rounded-full">{st}</span>
          ))}
        </div>

        <h1 className="text-xl font-bold text-foreground mb-2">{article.title}</h1>

        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
          <span>By {article.author_name || "Unknown"}</span>
          <span>Updated {format(new Date(article.updated_at), "MMM d, yyyy")}</span>
          <span className="flex items-center gap-1"><Eye size={11} /> {article.views || 0} views</span>
        </div>

        {/* Tags */}
        {(article.tags || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            <Tag size={12} className="text-muted-foreground mt-0.5" />
            {(article.tags as string[]).map((tag: string) => (
              <span key={tag} className="px-2 py-0.5 text-[11px] bg-muted text-muted-foreground rounded-md">{tag}</span>
            ))}
          </div>
        )}

        {/* Keywords */}
        {(article.issue_keywords || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mr-1">Keywords:</span>
            {(article.issue_keywords as string[]).map((kw: string) => (
              <span key={kw} className="px-1.5 py-0.5 text-[10px] border rounded text-muted-foreground">{kw}</span>
            ))}
          </div>
        )}

        {/* Like / Dislike */}
        <div className="flex items-center gap-3 pt-4 border-t">
          <span className="text-xs text-muted-foreground mr-1">Was this helpful?</span>
          <button
            onClick={() => likeMutation.mutate("like")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[hsl(142,50%,90%)] text-[hsl(142,60%,25%)] hover:bg-[hsl(142,50%,85%)] transition-colors"
          >
            <ThumbsUp size={13} /> {article.helpful_count || 0}
          </button>
          <button
            onClick={() => likeMutation.mutate("dislike")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[hsl(0,60%,92%)] text-[hsl(0,60%,35%)] hover:bg-[hsl(0,60%,88%)] transition-colors"
          >
            <ThumbsDown size={13} /> {article.dislike_count || 0}
          </button>
        </div>
      </div>

      {/* Video */}
      {article.video_url && (
        <div className="bg-card rounded-lg border p-5 mb-4">
          <h2 className="font-semibold text-sm text-foreground flex items-center gap-2 border-b pb-2 mb-3">
            <Video size={14} className="text-primary" /> Video Guide
          </h2>
          <div className="aspect-video rounded-lg overflow-hidden bg-muted">
            {article.video_url.includes("youtube.com") || article.video_url.includes("youtu.be") ? (
              <iframe
                src={article.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")}
                className="w-full h-full"
                allowFullScreen
                title="Video guide"
              />
            ) : (
              <video src={article.video_url} controls className="w-full h-full" />
            )}
          </div>
        </div>
      )}

      {/* Article content */}
      <div className="bg-card rounded-lg border p-6 mb-4">
        <div className="prose prose-sm max-w-none text-foreground">
          {article.content.split("\n").map((paragraph: string, i: number) => (
            paragraph.trim() ? <p key={i} className="text-sm text-foreground leading-relaxed mb-3">{paragraph}</p> : <br key={i} />
          ))}
        </div>
      </div>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <div className="bg-card rounded-lg border mb-4">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <BookOpen size={14} /> Frequently Asked Questions ({faqs.length})
            </h2>
          </div>
          <div className="divide-y">
            {faqs.map((faq: any, i: number) => (
              <div key={i}>
                <button
                  className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                >
                  {expandedFaq === i ? <ChevronDown size={14} className="text-primary shrink-0" /> : <ChevronRight size={14} className="text-muted-foreground shrink-0" />}
                  <span className="text-sm font-medium text-foreground">{faq.question}</span>
                </button>
                {expandedFaq === i && (
                  <div className="px-5 pb-4 pl-12">
                    <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comments */}
      <div className="bg-card rounded-lg border">
        <div className="px-5 py-4 border-b">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <MessageSquare size={14} /> Discussion ({comments.length})
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Share tips, corrections, or additional insights</p>
        </div>

        {/* Add comment */}
        <div className="p-4 border-b">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <span className="text-xs font-medium text-primary">{(profile?.full_name || "A")[0]}</span>
            </div>
            <div className="flex-1">
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment to help other users..."
                rows={2}
                className="text-sm mb-2"
              />
              <Button
                size="sm"
                onClick={() => addComment.mutate()}
                disabled={!comment.trim() || addComment.isPending}
                className="gap-1.5 h-7 text-xs"
              >
                <Send size={12} /> {addComment.isPending ? "Posting..." : "Post Comment"}
              </Button>
            </div>
          </div>
        </div>

        {/* Comment list */}
        {comments.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">No comments yet. Be the first to share your insights!</div>
        ) : (
          <div className="divide-y">
            {comments.map((c: any) => (
              <div key={c.id} className="p-4 flex gap-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <span className="text-xs font-medium text-muted-foreground">{(c.author_name || "A")[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-foreground">{c.author_name}</span>
                    <span className="text-[11px] text-muted-foreground">{format(new Date(c.created_at), "MMM d, yyyy 'at' h:mm a")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{c.content}</p>
                  {c.user_id === user?.id && (
                    <button
                      onClick={() => deleteComment.mutate(c.id)}
                      className="text-[11px] text-destructive hover:underline mt-1"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Article</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete "{article.title}"? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteArticle.mutate()} disabled={deleteArticle.isPending}>
              {deleteArticle.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
