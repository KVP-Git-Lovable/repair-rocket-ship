import { BookOpen, ExternalLink, ThumbsUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  issue: string;
  assetName?: string | null;
  description?: string | null;
}

export default function TicketKnowledgeArticles({ issue, assetName, description }: Props) {
  const searchTerms = [issue, assetName, description].filter(Boolean).join(" ").toLowerCase();

  const { data: articles = [] } = useQuery({
    queryKey: ["knowledge-articles-suggest", issue, assetName],
    queryFn: async () => {
      const { data, error } = await supabase.from("knowledge_articles").select("*").order("helpful_count", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Score and rank articles based on keyword matching
  const scoredArticles = articles
    .map((article: any) => {
      let score = 0;
      const keywords = [...(article.issue_keywords || []), ...(article.asset_types || []), ...(article.tags || [])];
      keywords.forEach((kw: string) => {
        if (searchTerms.includes(kw.toLowerCase())) score += 3;
      });
      // Partial word matching
      const words = searchTerms.split(/\s+/);
      keywords.forEach((kw: string) => {
        words.forEach((w) => {
          if (w.length > 2 && kw.toLowerCase().includes(w)) score += 1;
        });
      });
      // Title matching
      const titleWords = article.title.toLowerCase().split(/\s+/);
      words.forEach((w) => {
        if (w.length > 2 && titleWords.some((tw: string) => tw.includes(w))) score += 2;
      });
      return { ...article, score };
    })
    .filter((a) => a.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  if (scoredArticles.length === 0) return null;

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
        <BookOpen size={14} /> Suggested Knowledge Articles
      </h2>
      <div className="space-y-2">
        {scoredArticles.map((article) => (
          <div key={article.id} className="p-3 bg-muted/50 rounded-lg">
            <div className="flex items-start gap-2">
              <BookOpen size={14} className="text-primary shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-foreground">{article.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{article.content}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{article.category}</span>
                  {article.helpful_count > 0 && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <ThumbsUp size={10} /> {article.helpful_count}
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground">Match: {Math.min(article.score * 10, 100)}%</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
