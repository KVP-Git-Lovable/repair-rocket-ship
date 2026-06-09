import { useEffect, useMemo, useState } from "react";
import { Loader2, Save, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { modules, parentModules, getChildModules, ACTIONS, PermissionAction } from "@/lib/modules";

interface Role { id: string; name: string; }
interface Permission {
  module_key: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
}

const actionLabel: Record<PermissionAction, string> = {
  view: "View", create: "Create", edit: "Edit", delete: "Delete", approve: "Approve", export: "Export",
};

const emptyPerm = (key: string): Permission => ({
  module_key: key,
  can_view: false, can_create: false, can_edit: false, can_delete: false, can_approve: false, can_export: false,
});

export default function PermissionSets() {
  const { toast } = useToast();
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleId, setRoleId] = useState<string>("");
  const [perms, setPerms] = useState<Map<string, Permission>>(new Map());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("user_roles_master").select("id,name").eq("status", "active").order("name");
      if (data && data.length) {
        setRoles(data);
        setRoleId(data[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    if (!roleId) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("role_permissions")
        .select("module_key,can_view,can_create,can_edit,can_delete,can_approve,can_export")
        .eq("role_id", roleId);
      const map = new Map<string, Permission>();
      modules.forEach(m => map.set(m.key, emptyPerm(m.key)));
      (data || []).forEach(p => map.set(p.module_key, p as Permission));
      setPerms(map);
      setLoading(false);
    })();
  }, [roleId]);

  const toggle = (key: string, action: PermissionAction) => {
    setPerms(prev => {
      const m = new Map(prev);
      const cur = m.get(key) || emptyPerm(key);
      const field = `can_${action}` as keyof Permission;
      const next = { ...cur, [field]: !cur[field] } as Permission;
      m.set(key, next);
      // cascade to children
      getChildModules(key).forEach(c => {
        const cp = m.get(c.key) || emptyPerm(c.key);
        m.set(c.key, { ...cp, [field]: next[field] } as Permission);
      });
      return m;
    });
  };

  const toggleAll = (key: string, checked: boolean) => {
    setPerms(prev => {
      const m = new Map(prev);
      const apply = (k: string) => {
        const cp = m.get(k) || emptyPerm(k);
        m.set(k, { ...cp, can_view: checked, can_create: checked, can_edit: checked, can_delete: checked, can_approve: checked, can_export: checked });
      };
      apply(key);
      getChildModules(key).forEach(c => apply(c.key));
      return m;
    });
  };

  const save = async () => {
    if (!roleId) return;
    setSaving(true);
    await supabase.from("role_permissions").delete().eq("role_id", roleId);
    const rows = Array.from(perms.values())
      .filter(p => p.can_view || p.can_create || p.can_edit || p.can_delete || p.can_approve || p.can_export)
      .map(p => ({ ...p, role_id: roleId }));
    if (rows.length) {
      const { error } = await supabase.from("role_permissions").insert(rows);
      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
    }
    toast({ title: "Permissions saved" });
    setSaving(false);
  };

  const Row = ({ k, name, child }: { k: string; name: string; child?: boolean }) => {
    const p = perms.get(k) || emptyPerm(k);
    const all = ACTIONS.every(a => p[`can_${a}` as keyof Permission]);
    return (
      <TableRow>
        <TableCell className={child ? "pl-8" : "font-medium"}>
          {child && <span className="text-muted-foreground mr-2">└</span>}
          {name}
        </TableCell>
        <TableCell className="text-center">
          <Checkbox checked={all} onCheckedChange={(c) => toggleAll(k, !!c)} />
        </TableCell>
        {ACTIONS.map(a => (
          <TableCell key={a} className="text-center">
            <Checkbox checked={!!p[`can_${a}` as keyof Permission]} onCheckedChange={() => toggle(k, a)} />
          </TableCell>
        ))}
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-semibold">Permission Sets</h1>
            <p className="text-muted-foreground">Assign module-level access per role</p>
          </div>
        </div>
        <Button onClick={save} disabled={saving || !roleId}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Permissions
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <CardTitle className="text-base">Role</CardTitle>
            <Select value={roleId} onValueChange={setRoleId}>
              <SelectTrigger className="w-[260px]">
                <SelectValue placeholder={roles.length ? "Select a role" : "No roles yet"} />
              </SelectTrigger>
              <SelectContent>
                {roles.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : !roleId ? (
            <div className="py-8 text-center text-muted-foreground">Create a role first to configure permissions.</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[280px]">Module</TableHead>
                    <TableHead className="text-center w-[70px]">All</TableHead>
                    {ACTIONS.map(a => (
                      <TableHead key={a} className="text-center w-[80px]">{actionLabel[a]}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parentModules.map(parent => (
                    <FragmentRow key={parent.key} parent={parent} Row={Row} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FragmentRow({ parent, Row }: { parent: { key: string; name: string }; Row: any }) {
  const children = getChildModules(parent.key);
  return (
    <>
      <Row k={parent.key} name={parent.name} />
      {children.map(c => <Row key={c.key} k={c.key} name={c.name} child />)}
    </>
  );
}
