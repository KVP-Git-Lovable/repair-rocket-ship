import { useState } from "react";
import { Search, Plus, BookOpen, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import KBArticleDetail from "@/components/knowledge/KBArticleDetail";
import KBArticleEditor from "@/components/knowledge/KBArticleEditor";
import KBArticleCard from "@/components/knowledge/KBArticleCard";

const categories = ["All", "Troubleshooting", "How-To", "Safety", "Maintenance", "Installation", "General"];
const assetCategories = ["All Assets", "HVAC", "Power", "Safety", "Elevator", "Plumbing", "Electrical", "Fire System"];

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeAsset, setActiveAsset] = useState("All Assets");
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<any>(null);

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ["knowledge-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_articles")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = articles.filter((a: any) => {
    const matchCat = activeCategory === "All" || a.category === activeCategory;
    const matchAsset = activeAsset === "All Assets" || (a.asset_types || []).includes(activeAsset);
    const matchSearch =
      !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase()) ||
      (a.tags || []).some((t: string) => t.toLowerCase().includes(search.toLowerCase())) ||
      (a.issue_keywords || []).some((k: string) => k.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchAsset && matchSearch;
  });

  const openCreate = () => {
    setEditingArticle(null);
    setEditorOpen(true);
  };

  const openEdit = (article: any) => {
    setEditingArticle(article);
    setEditorOpen(true);
    setSelectedArticleId(null);
  };

  if (selectedArticleId) {
    return (
      <KBArticleDetail
        articleId={selectedArticleId}
        onBack={() => setSelectedArticleId(null)}
        onEdit={openEdit}
      />
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">Wiki-style guides, troubleshooting, and service documentation</p>
        </div>
        <Button size="sm" onClick={openCreate} className="gap-1.5">
          <Plus size={14} /> New Article
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="stat-card">
          <div className="text-2xl font-bold text-foreground">{articles.length}</div>
          <div className="text-xs text-muted-foreground">Total Articles</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold text-[hsl(var(--success))]">
            {articles.reduce((sum: number, a: any) => sum + (a.helpful_count || 0), 0)}
          </div>
          <div className="text-xs text-muted-foreground">Total Likes</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold text-[hsl(var(--info))]">
            {articles.reduce((sum: number, a: any) => sum + (a.views || 0), 0)}
          </div>
          <div className="text-xs text-muted-foreground">Total Views</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold text-foreground">
            {articles.filter((a: any) => a.video_url).length}
          </div>
          <div className="text-xs text-muted-foreground">Video Articles</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${
                  activeCategory === cat
                    ? "bg-card text-foreground font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial sm:ml-auto">
            <Search size={14} className="text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles, tags, keywords..."
              className="bg-transparent text-sm outline-none w-full sm:w-56 placeholder:text-muted-foreground"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter size={14} className="text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground shrink-0">Asset:</span>
          {assetCategories.map((ac) => (
            <button
              key={ac}
              onClick={() => setActiveAsset(ac)}
              className={`px-2 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                activeAsset === ac
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {ac}
            </button>
          ))}
        </div>
      </div>

      {/* Articles */}
      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading articles...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <BookOpen size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No articles found. Create your first knowledge article!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((article: any) => (
            <KBArticleCard
              key={article.id}
              article={article}
              onClick={() => setSelectedArticleId(article.id)}
            />
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <KBArticleEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        article={editingArticle}
      />
    </div>
  );
}
