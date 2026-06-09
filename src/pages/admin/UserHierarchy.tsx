import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, GitBranch, List, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface UserNode {
  id: string;
  username: string;
  role_name?: string | null;
  reports_to?: string | null;
  children: UserNode[];
}

const initials = (n: string) => n.split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase();

const levelBg = (l: number) => ["bg-muted/60", "bg-blue-50 dark:bg-blue-950/30", "bg-green-50 dark:bg-green-950/30", "bg-yellow-50 dark:bg-yellow-950/30"][Math.min(l, 3)];

function ListRow({ node, level = 0 }: { node: UserNode; level?: number }) {
  const [expanded, setExpanded] = useState(true);
  const has = node.children.length > 0;
  return (
    <div className="relative">
      <div
        className={cn("flex items-center gap-3 p-3 rounded-lg mb-1", levelBg(level), has && "cursor-pointer")}
        style={{ marginLeft: level * 24 }}
        onClick={() => has && setExpanded(!expanded)}
      >
        {has ? (expanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />) : <div className="w-4" />}
        <div className="h-9 w-9 rounded-full bg-background border-2 border-border flex items-center justify-center text-xs font-semibold">{initials(node.username)}</div>
        <span className="font-medium">{node.username}</span>
        {node.role_name && <Badge variant="outline" className="text-xs">{node.role_name}</Badge>}
        <Badge variant="secondary" className="text-xs">L{level}</Badge>
        {has && <span className="ml-auto text-xs text-muted-foreground inline-flex items-center gap-1"><Users className="h-3 w-3" />{node.children.length}</span>}
      </div>
      {expanded && has && node.children.map(c => <ListRow key={c.id} node={c} level={level + 1} />)}
    </div>
  );
}

function OrgNode({ node }: { node: UserNode }) {
  const [expanded, setExpanded] = useState(true);
  const has = node.children.length > 0;
  return (
    <div className="flex flex-col items-center">
      <div className="flex flex-col items-center cursor-pointer" onClick={() => has && setExpanded(!expanded)}>
        <div className="relative w-16 h-16 rounded-full border-2 border-primary flex items-center justify-center bg-card shadow-sm">
          <span className="text-lg font-semibold">{initials(node.username)}</span>
          {has && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-background border flex items-center justify-center">
              {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </div>
          )}
        </div>
        <div className="mt-2 text-center max-w-[120px]">
          <p className="font-medium text-sm truncate">{node.username}</p>
          <p className="text-xs text-muted-foreground truncate">{node.role_name || "No Role"}</p>
        </div>
      </div>
      {expanded && has && (
        <div className="relative mt-4">
          <div className="absolute left-1/2 -top-4 w-px h-4 bg-border" />
          {node.children.length > 1 && (
            <div className="absolute top-0 h-px bg-border" style={{ left: `calc(50% - ${(node.children.length - 1) * 60}px)`, width: `${(node.children.length - 1) * 120}px` }} />
          )}
          <div className="flex gap-6 pt-4">
            {node.children.map(c => (
              <div key={c.id} className="relative">
                <div className="absolute left-1/2 -top-4 w-px h-4 bg-border" />
                <OrgNode node={c} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserHierarchy() {
  const [tree, setTree] = useState<UserNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"tree" | "list">("tree");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("profiles")
        .select("id, username, full_name, email, reports_to, role_id, user_roles_master(name)")
        .order("username");
      const nodes: UserNode[] = (data || []).map((u: any) => ({
        id: u.id,
        username: u.username || u.full_name || u.email || "Unnamed",
        reports_to: u.reports_to,
        role_name: u.user_roles_master?.name,
        children: [],
      }));
      const map = new Map(nodes.map(n => [n.id, n]));
      const roots: UserNode[] = [];
      nodes.forEach(n => {
        if (n.reports_to && map.has(n.reports_to)) map.get(n.reports_to)!.children.push(n);
        else roots.push(n);
      });
      setTree(roots);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-semibold">User Hierarchy</h1>
            <p className="text-muted-foreground">Reporting structure across the organization</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
          <Button variant={view === "tree" ? "default" : "ghost"} size="sm" onClick={() => setView("tree")} className="gap-2"><GitBranch className="h-4 w-4" />Tree</Button>
          <Button variant={view === "list" ? "default" : "ghost"} size="sm" onClick={() => setView("list")} className="gap-2"><List className="h-4 w-4" />List</Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : tree.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No users yet. Assign "Reports To" on the Users page.</div>
          ) : view === "tree" ? (
            <div className="overflow-x-auto pb-4">
              <div className="min-w-max flex flex-wrap gap-8 justify-center p-4">
                {tree.map(n => <OrgNode key={n.id} node={n} />)}
              </div>
            </div>
          ) : (
            <div className="space-y-1">{tree.map(n => <ListRow key={n.id} node={n} />)}</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
