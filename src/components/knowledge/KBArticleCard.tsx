import { BookOpen, ThumbsUp, ThumbsDown, Eye, Video, HelpCircle } from "lucide-react";
import { format } from "date-fns";

interface Props {
  article: any;
  onClick: () => void;
}

export default function KBArticleCard({ article, onClick }: Props) {
  const hasVideo = !!article.video_url;
  const hasFaq = (article.faqs as any[])?.length > 0;

  return (
    <div
      onClick={onClick}
      className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer group"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <BookOpen size={18} className="text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-foreground text-sm leading-tight line-clamp-2">
            {article.title}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">{article.category}</div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
        {article.content.substring(0, 120)}...
      </p>

      {/* Tags */}
      {(article.tags || []).length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {(article.tags as string[]).slice(0, 4).map((tag: string) => (
            <span key={tag} className="px-1.5 py-0.5 text-[10px] bg-muted text-muted-foreground rounded">
              {tag}
            </span>
          ))}
          {(article.tags as string[]).length > 4 && (
            <span className="text-[10px] text-muted-foreground">+{(article.tags as string[]).length - 4}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-3 pt-3 border-t text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <ThumbsUp size={11} /> {article.helpful_count || 0}
        </span>
        <span className="flex items-center gap-1">
          <ThumbsDown size={11} /> {article.dislike_count || 0}
        </span>
        <span className="flex items-center gap-1">
          <Eye size={11} /> {article.views || 0}
        </span>
        {hasVideo && <span title="Has video"><Video size={11} className="text-primary" /></span>}
        {hasFaq && <span title="Has FAQ"><HelpCircle size={11} className="text-primary" /></span>}
        <span className="ml-auto">{format(new Date(article.updated_at), "MMM d, yyyy")}</span>
      </div>
    </div>
  );
}
