import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Star, CircleDot, Wrench, TrendingUp, Clock, Award, MapPin, Phone,
  Mail, Calendar, GraduationCap, Target, Briefcase, Plus, Users, Package,
  DollarSign, FileText, ThumbsUp, ThumbsDown, Layers, BarChart3, Edit, Save, X,
  ShieldCheck, AlertCircle, Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

const statusColors: Record<string, string> = {
  "On Site": "text-[hsl(var(--warning))]", Available: "text-[hsl(var(--success))]",
  "In Transit": "text-primary", "Off Duty": "text-muted-foreground",
};
const proficiencyLabels = ["", "Beginner", "Basic", "Intermediate", "Advanced", "Expert"];
const proficiencyColors = ["", "text-muted-foreground", "text-[hsl(var(--info))]", "text-[hsl(var(--warning))]", "text-[hsl(var(--success))]", "text-primary"];
const priorityBadge: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const ticketStatusBadge: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

function computeCompetency(tickets: any[], feedbacks: any[], skills: any[], experience: number, certifications: any[], framework: any[]) {
  const ticketCount = tickets.length;
  const resolvedCount = tickets.filter(t => t.status === "Resolved").length;
  const resolutionRate = ticketCount > 0 ? (resolvedCount / ticketCount) * 100 : 0;

  const avgRating = feedbacks.length > 0 ? feedbacks.reduce((s: number, f: any) => s + f.rating, 0) / feedbacks.length : 0;
  const avgProficiency = skills.length > 0 ? skills.reduce((s: number, sk: any) => s + sk.proficiency_level, 0) / skills.length : 0;

  // Factor in certifications (max 10 = 100%)
  const certScore = Math.min(certifications.filter((c: any) => c.status === "Active").length, 10) * 10;

  // Factor in feedback skill ratings
  const skillRatings = feedbacks.flatMap((f: any) => (f.skill_ratings || []).map((r: any) => r.rating)).filter(Boolean);
  const avgSkillRating = skillRatings.length > 0 ? skillRatings.reduce((a: number, b: number) => a + b, 0) / skillRatings.length : 0;

  // Weighted score: resolution (25%), rating (20%), skills (20%), experience (15%), certs (10%), skill ratings (10%)
  const score = Math.round(
    (resolutionRate * 0.25) +
    (avgRating * 20 * 0.20) +
    (avgProficiency * 20 * 0.20) +
    (Math.min(experience, 10) * 10 * 0.15) +
    (certScore * 0.10) +
    (avgSkillRating * 20 * 0.10)
  );

  const clampedScore = Math.min(100, score);

  // Map to framework level
  let level = "Unrated";
  let color = "#6b7280";
  if (framework.length > 0) {
    const match = framework.find((f: any) => clampedScore >= f.min_score && clampedScore <= f.max_score);
    if (match) {
      level = match.level_name;
      color = match.color;
    }
  } else {
    if (clampedScore >= 70) level = "Expert";
    else if (clampedScore >= 40) level = "Building Competency";
    else level = "Early";
  }

  return { score: clampedScore, level, color };
}

export default function EngineerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ skill_name: "", proficiency_level: 1, skill_master_id: "", brand_id: "" });

  const { data: engineer, isLoading } = useQuery({
    queryKey: ["engineer", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Hierarchy - who this engineer reports to
  const { data: reportsToEngineer } = useQuery({
    queryKey: ["reports-to", engineer?.reports_to],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").eq("id", (engineer as any).reports_to).single();
      if (error) return null;
      return data;
    },
    enabled: !!(engineer as any)?.reports_to,
  });

  // Direct reports
  const { data: directReports = [] } = useQuery({
    queryKey: ["direct-reports", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name, role, status").eq("reports_to", id!).order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Dispatchers who manage this engineer
  const { data: managingDispatchers = [] } = useQuery({
    queryKey: ["managing-dispatchers", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatcher_engineers").select("*, dispatchers!dispatcher_engineers_dispatcher_id_fkey(id, name, role)").eq("engineer_id", id!);
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // All dispatchers for reports_to dropdown
  const { data: allDispatchers = [] } = useQuery({
    queryKey: ["all-dispatchers-for-hierarchy"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name, role").order("name");
      if (error) throw error;
      return data.filter((d: any) => d.id !== id);
    },
    enabled: !!id,
  });

  // Skill master for dropdown
  const { data: skillMaster = [] } = useQuery({
    queryKey: ["skill-master"],
    queryFn: async () => {
      const { data, error } = await supabase.from("skill_master").select("*, brands(name)").order("skill_name");
      if (error) throw error;
      return data;
    },
  });

  // Competency framework
  const { data: competencyFramework = [] } = useQuery({
    queryKey: ["competency-framework"],
    queryFn: async () => {
      const { data, error } = await supabase.from("competency_framework").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: skills = [] } = useQuery({
    queryKey: ["engineer_skills", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_skills").select("*").eq("dispatcher_id", id!).order("proficiency_level", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["engineer-tickets", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("*")
        .or(`dispatcher_name.eq.${engineer?.name},engineer_name.eq.${engineer?.name}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!engineer?.name,
  });

  const { data: feedbacks = [] } = useQuery({
    queryKey: ["engineer-feedback", id],
    queryFn: async () => {
      if (!tickets.length) return [];
      const ticketIds = tickets.map((t: any) => t.id);
      const { data, error } = await supabase.from("ticket_feedback").select("*").in("ticket_id", ticketIds).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: tickets.length > 0,
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ["engineer-expenses", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("expenses").select("*").eq("dispatcher_name", engineer?.name).order("submitted_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!engineer?.name,
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["engineer-invoices", id],
    queryFn: async () => {
      if (!tickets.length) return [];
      const ticketIds = tickets.map((t: any) => t.id);
      const { data, error } = await supabase.from("invoices").select("*").in("ticket_id", ticketIds).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: tickets.length > 0,
  });

  const { data: escalations = [] } = useQuery({
    queryKey: ["engineer-escalations", id],
    queryFn: async () => {
      if (!tickets.length) return [];
      const ticketIds = tickets.map((t: any) => t.id);
      const { data, error } = await supabase.from("escalations").select("*").in("ticket_id", ticketIds).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: tickets.length > 0,
  });
  const { data: certifications = [] } = useQuery({
    queryKey: ["engineer-certifications", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_certifications").select("*").eq("dispatcher_id", id!).order("expiry_date", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const [certDialogOpen, setCertDialogOpen] = useState(false);
  const [newCert, setNewCert] = useState({ certification_name: "", issuing_authority: "", certification_number: "", issue_date: "", expiry_date: "", notes: "" });

  const addCert = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("engineer_certifications").insert({
        dispatcher_id: id, certification_name: newCert.certification_name,
        issuing_authority: newCert.issuing_authority || null,
        certification_number: newCert.certification_number || null,
        issue_date: newCert.issue_date || null, expiry_date: newCert.expiry_date || null,
        notes: newCert.notes || null,
        status: newCert.expiry_date && new Date(newCert.expiry_date) < new Date() ? "Expired" : "Active",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engineer-certifications", id] });
      setCertDialogOpen(false);
      setNewCert({ certification_name: "", issuing_authority: "", certification_number: "", issue_date: "", expiry_date: "", notes: "" });
      toast.success("Certification added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteCert = useMutation({
    mutationFn: async (certId: string) => {
      const { error } = await supabase.from("engineer_certifications").delete().eq("id", certId);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["engineer-certifications", id] }); toast.success("Removed"); },
    onError: (e) => toast.error(e.message),
  });

  const updateEngineer = useMutation({
    mutationFn: async (updates: any) => {
      const { error } = await supabase.from("dispatchers").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engineer", id] });
      queryClient.invalidateQueries({ queryKey: ["dispatchers"] });
      setEditing(false);
      toast.success("Profile updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const addSkill = useMutation({
    mutationFn: async () => {
      const sm = skillMaster.find((s: any) => s.id === newSkill.skill_master_id);
      const { error } = await supabase.from("engineer_skills").insert({
        dispatcher_id: id,
        skill_name: sm ? sm.skill_name : newSkill.skill_name,
        proficiency_level: newSkill.proficiency_level,
        skill_master_id: newSkill.skill_master_id || null,
        brand_id: sm?.brand_id || newSkill.brand_id || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engineer_skills", id] });
      setSkillDialogOpen(false);
      setNewSkill({ skill_name: "", proficiency_level: 1, skill_master_id: "", brand_id: "" });
      toast.success("Skill added");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>;
  if (!engineer) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Engineer not found</div>;

  const competency = computeCompetency(tickets, feedbacks, skills, Number(engineer.experience_years) || 0, certifications, competencyFramework);
  const resolvedTickets = tickets.filter((t: any) => t.status === "Resolved").length;
  const avgFeedbackRating = feedbacks.length ? (feedbacks.reduce((s: number, f: any) => s + f.rating, 0) / feedbacks.length).toFixed(1) : "—";
  const totalRevenue = invoices.reduce((s: number, i: any) => s + Number(i.total || 0), 0);
  const totalExpenses = expenses.reduce((s: number, e: any) => s + Number(e.amount || 0), 0);

  // Unique customers, regions, assets from tickets
  const uniqueCustomers = [...new Set(tickets.map((t: any) => t.customer_name).filter(Boolean))];
  const uniqueAssets = [...new Set(tickets.map((t: any) => t.asset_name).filter(Boolean))];
  const uniqueRegions = [...new Set(tickets.map((t: any) => t.location_address).filter(Boolean))];

  // Asset expertise: count tickets per asset, categorize
  const assetCounts: Record<string, number> = {};
  tickets.forEach((t: any) => { if (t.asset_name) assetCounts[t.asset_name] = (assetCounts[t.asset_name] || 0) + 1; });
  const assetExpertise = Object.entries(assetCounts)
    .sort(([, a], [, b]) => b - a)
    .map(([asset, count]) => ({
      asset, count,
      level: count >= 10 ? "Expert" : count >= 5 ? "Mid" : "Novice",
      badge: count >= 10 ? "status-resolved" : count >= 5 ? "status-progress" : "status-open",
    }));

  // SLA performance from tickets
  const slaBreaches = tickets.filter((t: any) => {
    if (!t.sla || !t.created_at) return false;
    const slaHours = parseInt(t.sla);
    if (isNaN(slaHours)) return false;
    const created = new Date(t.created_at);
    const now = t.status === "Resolved" ? new Date(t.updated_at) : new Date();
    const elapsed = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    return elapsed > slaHours && t.status !== "Resolved";
  }).length;

  const competencyColor = competency.level === "Expert" ? "text-[hsl(var(--success))]" : competency.level === "Building Competency" ? "text-[hsl(var(--warning))]" : "text-muted-foreground";
  const competencyBg = competency.level === "Expert" ? "bg-[hsl(var(--success))]" : competency.level === "Building Competency" ? "bg-[hsl(var(--warning))]" : "bg-muted-foreground";

  const startEdit = () => { setEditData({ ...engineer }); setEditing(true); };
  const saveEdit = () => {
    if (!editData) return;
    updateEngineer.mutate({
      name: editData.name, role: editData.role, phone: editData.phone, email: editData.email,
      location: editData.location, region: editData.region, bio: editData.bio,
      qualification: editData.qualification, specialization: editData.specialization,
      aspiration: editData.aspiration, experience_years: editData.experience_years,
      certifications: editData.certifications,
      date_of_joining: editData.date_of_joining || null,
    });
  };

  return (
    <div>
      <button onClick={() => navigate("/dispatchers")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft size={16} /> Back to Engineers
      </button>

      {/* Header */}
      <div className="bg-card rounded-lg border p-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0">
            {engineer.avatar || engineer.name?.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{engineer.name}</h1>
              <div className={`flex items-center gap-1 text-sm font-medium ${statusColors[engineer.status] || "text-muted-foreground"}`}>
                <CircleDot size={14} /> {engineer.status}
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${competencyBg}/15 ${competencyColor}`}>
                {competency.level} · {competency.score}%
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{engineer.role} {engineer.specialization ? `· ${engineer.specialization}` : ""}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mt-2">
              {engineer.phone && <span className="flex items-center gap-1"><Phone size={12} /> {engineer.phone}</span>}
              {engineer.email && <span className="flex items-center gap-1"><Mail size={12} /> {engineer.email}</span>}
              {engineer.location && <span className="flex items-center gap-1"><MapPin size={12} /> {engineer.location}</span>}
              {engineer.region && <span className="flex items-center gap-1"><MapPin size={12} /> Region: {engineer.region}</span>}
              {engineer.date_of_joining && <span className="flex items-center gap-1"><Calendar size={12} /> Joined: {engineer.date_of_joining}</span>}
              {engineer.experience_years > 0 && <span className="flex items-center gap-1"><Briefcase size={12} /> {engineer.experience_years} yrs exp</span>}
            </div>
            {engineer.bio && <p className="text-sm text-muted-foreground mt-2 italic">"{engineer.bio}"</p>}
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={editing ? saveEdit : startEdit}>
            {editing ? <><Save size={14} /> Save</> : <><Edit size={14} /> Edit</>}
          </Button>
        </div>

        {/* Edit form */}
        {editing && editData && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1"><Label className="text-xs">Name</Label><Input value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Role</Label>
                <Select value={editData.role} onValueChange={(v) => setEditData({ ...editData, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Technician", "Senior Technician", "Lead Engineer", "Specialist"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={editData.phone || ""} onChange={(e) => setEditData({ ...editData, phone: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Email</Label><Input value={editData.email || ""} onChange={(e) => setEditData({ ...editData, email: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1"><Label className="text-xs">Location</Label><Input value={editData.location || ""} onChange={(e) => setEditData({ ...editData, location: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Region</Label><Input value={editData.region || ""} onChange={(e) => setEditData({ ...editData, region: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Experience (yrs)</Label><Input type="number" value={editData.experience_years || ""} onChange={(e) => setEditData({ ...editData, experience_years: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Date of Joining</Label><Input type="date" value={editData.date_of_joining || ""} onChange={(e) => setEditData({ ...editData, date_of_joining: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">Qualification</Label><Input value={editData.qualification || ""} onChange={(e) => setEditData({ ...editData, qualification: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Specialization</Label><Input value={editData.specialization || ""} onChange={(e) => setEditData({ ...editData, specialization: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">Aspiration</Label><Input value={editData.aspiration || ""} onChange={(e) => setEditData({ ...editData, aspiration: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Bio</Label><Textarea value={editData.bio || ""} onChange={(e) => setEditData({ ...editData, bio: e.target.value })} rows={2} /></div>
            <Button variant="ghost" size="sm" onClick={() => setEditing(false)} className="gap-1"><X size={14} /> Cancel</Button>
          </div>
        )}
      </div>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Tickets</div><div className="text-lg font-bold text-foreground">{tickets.length}</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Resolved</div><div className="text-lg font-bold text-[hsl(var(--success))]">{resolvedTickets}</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">SLA Breaches</div><div className="text-lg font-bold text-destructive">{slaBreaches}</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Avg Rating</div><div className="text-lg font-bold text-[hsl(var(--warning))]">{avgFeedbackRating} ★</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Skills</div><div className="text-lg font-bold text-foreground">{skills.length}</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Revenue</div><div className="text-lg font-bold text-foreground">₹{(totalRevenue / 1000).toFixed(0)}k</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Expenses</div><div className="text-lg font-bold text-foreground">₹{(totalExpenses / 1000).toFixed(0)}k</div></div>
        <div className="stat-card"><div className="text-[10px] text-muted-foreground mb-1">Escalations</div><div className="text-lg font-bold text-foreground">{escalations.length}</div></div>
      </div>

      {/* Competency Score Visual */}
      <div className="bg-card rounded-lg border p-5 mb-6">
        <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2"><BarChart3 size={16} /> Competency Score</h2>
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20">
            <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={competency.level === "Expert" ? "hsl(var(--success))" : competency.level === "Building Competency" ? "hsl(var(--warning))" : "hsl(var(--muted-foreground))"} strokeWidth="3" strokeDasharray={`${competency.score}, 100`} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center"><span className="text-lg font-bold text-foreground">{competency.score}</span></div>
          </div>
          <div className="flex-1">
            <div className={`text-lg font-bold ${competencyColor}`}>{competency.level}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Based on: Resolution rate ({tickets.length > 0 ? Math.round(resolvedTickets / tickets.length * 100) : 0}%) · Avg rating ({avgFeedbackRating}) · Skill proficiency · Experience ({engineer.experience_years || 0} yrs)
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="skills" className="space-y-4">
        <TabsList className="flex flex-wrap gap-1 h-auto">
          <TabsTrigger value="skills" className="gap-1.5"><Wrench size={14} /> Skills & Expertise</TabsTrigger>
          <TabsTrigger value="tickets" className="gap-1.5"><FileText size={14} /> Tickets</TabsTrigger>
          <TabsTrigger value="feedback" className="gap-1.5"><Star size={14} /> Feedback</TabsTrigger>
          <TabsTrigger value="coverage" className="gap-1.5"><Users size={14} /> Coverage</TabsTrigger>
          <TabsTrigger value="certifications" className="gap-1.5"><ShieldCheck size={14} /> Certifications</TabsTrigger>
          <TabsTrigger value="financials" className="gap-1.5"><DollarSign size={14} /> Financials</TabsTrigger>
        </TabsList>

        {/* Skills Tab */}
        <TabsContent value="skills">
          <div className="bg-card rounded-lg border">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="font-semibold text-foreground">Skill Mapping & Asset Expertise</h2>
              <Dialog open={skillDialogOpen} onOpenChange={setSkillDialogOpen}>
                <DialogTrigger asChild><Button size="sm" className="gap-1.5"><Plus size={14} /> Add Skill</Button></DialogTrigger>
                <DialogContent className="sm:max-w-sm">
                  <DialogHeader><DialogTitle>Add Skill</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div className="space-y-2"><Label>Skill Name *</Label><Input value={newSkill.skill_name} onChange={(e) => setNewSkill({ ...newSkill, skill_name: e.target.value })} placeholder="e.g. HVAC Systems" /></div>
                    <div className="space-y-2"><Label>Starting Level</Label>
                      <Select value={String(newSkill.proficiency_level)} onValueChange={(v) => setNewSkill({ ...newSkill, proficiency_level: parseInt(v) })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{[1, 2, 3, 4, 5].map(l => <SelectItem key={l} value={String(l)}>{l} — {proficiencyLabels[l]}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <Button onClick={() => addSkill.mutate()} className="w-full" disabled={!newSkill.skill_name || addSkill.isPending}>Add Skill</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Skills list */}
            {skills.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No skills mapped yet.</div>
            ) : (
              <div className="divide-y">
                {skills.map((skill: any) => (
                  <div key={skill.id} className="px-5 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm text-foreground flex items-center gap-2"><Wrench size={14} className="text-muted-foreground" /> {skill.skill_name}</span>
                      <span className={`text-xs font-semibold ${proficiencyColors[skill.proficiency_level]}`}>{proficiencyLabels[skill.proficiency_level]} (L{skill.proficiency_level})</span>
                    </div>
                    <div className="flex gap-1 mb-2">{[1, 2, 3, 4, 5].map(l => <div key={l} className={`h-2 flex-1 rounded-full ${l <= skill.proficiency_level ? "bg-primary" : "bg-muted"}`} />)}</div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{skill.tickets_resolved} tickets</span>
                      <span>Avg: {Number(skill.avg_resolution_hours).toFixed(1)}h</span>
                      {skill.last_used && <span>Last: {new Date(skill.last_used).toLocaleDateString()}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Asset Expertise */}
          {assetExpertise.length > 0 && (
            <div className="bg-card rounded-lg border mt-4">
              <div className="px-5 py-4 border-b"><h2 className="font-semibold text-foreground flex items-center gap-2"><Package size={16} /> Product / Asset Expertise</h2></div>
              <div className="divide-y">
                {assetExpertise.map(a => (
                  <div key={a.asset} className="px-5 py-3 flex items-center justify-between">
                    <span className="text-sm text-foreground">{a.asset}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{a.count} tickets</span>
                      <span className={`status-badge ${a.badge}`}>{a.level}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets">
          <div className="bg-card rounded-lg border overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/50">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Ticket</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Customer</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Issue</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Priority</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">SLA</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
              </tr></thead>
              <tbody>
                {tickets.slice(0, 50).map((t: any) => (
                  <tr key={t.id} onClick={() => navigate(`/tickets/${t.id}`)} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
                    <td className="py-3 px-4 font-mono text-primary text-xs">{t.ticket_number}</td>
                    <td className="py-3 px-4 text-foreground">{t.customer_name}</td>
                    <td className="py-3 px-4 text-muted-foreground max-w-[200px] truncate">{t.issue}</td>
                    <td className="py-3 px-4"><span className={`status-badge ${priorityBadge[t.priority] || "status-open"}`}>{t.priority}</span></td>
                    <td className="py-3 px-4"><span className={`status-badge ${ticketStatusBadge[t.status] || "status-open"}`}>{t.status}</span></td>
                    <td className="py-3 px-4 text-muted-foreground">{t.sla || "—"}</td>
                    <td className="py-3 px-4 text-muted-foreground text-xs">{format(new Date(t.created_at), "MMM d, yyyy")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tickets.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No tickets assigned yet.</div>}
          </div>
        </TabsContent>

        {/* Feedback Tab */}
        <TabsContent value="feedback">
          <div className="space-y-3">
            {feedbacks.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No feedback received yet.</div>
            ) : feedbacks.map((f: any) => (
              <div key={f.id} className="bg-card rounded-lg border p-4">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <span className="font-medium text-sm text-foreground">{f.customer_name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{f.ticket_number} · {f.category}</span>
                  </div>
                  <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map(s => <Star key={s} size={14} className={s <= f.rating ? "fill-[hsl(var(--warning))] text-[hsl(var(--warning))]" : "text-muted-foreground"} />)}</div>
                </div>
                {f.feedback_text && <p className="text-sm text-muted-foreground">{f.feedback_text}</p>}
                <div className="text-xs text-muted-foreground mt-1">{format(new Date(f.created_at), "MMM d, yyyy")}</div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Coverage Tab */}
        <TabsContent value="coverage">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card rounded-lg border">
              <div className="px-5 py-3 border-b font-semibold text-sm text-foreground flex items-center gap-2"><Users size={14} /> Customers ({uniqueCustomers.length})</div>
              <div className="p-3 space-y-1 max-h-64 overflow-y-auto">
                {uniqueCustomers.map(c => <div key={c} className="text-sm text-muted-foreground px-2 py-1 rounded hover:bg-muted/50">{c}</div>)}
                {uniqueCustomers.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">None</div>}
              </div>
            </div>
            <div className="bg-card rounded-lg border">
              <div className="px-5 py-3 border-b font-semibold text-sm text-foreground flex items-center gap-2"><MapPin size={14} /> Regions / Sites ({uniqueRegions.length})</div>
              <div className="p-3 space-y-1 max-h-64 overflow-y-auto">
                {uniqueRegions.map(r => <div key={r} className="text-sm text-muted-foreground px-2 py-1 rounded hover:bg-muted/50">{r}</div>)}
                {uniqueRegions.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">None</div>}
              </div>
            </div>
            <div className="bg-card rounded-lg border">
              <div className="px-5 py-3 border-b font-semibold text-sm text-foreground flex items-center gap-2"><Package size={14} /> Assets ({uniqueAssets.length})</div>
              <div className="p-3 space-y-1 max-h-64 overflow-y-auto">
                {uniqueAssets.map(a => <div key={a} className="text-sm text-muted-foreground px-2 py-1 rounded hover:bg-muted/50">{a}</div>)}
                {uniqueAssets.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">None</div>}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Certifications Tab */}
        <TabsContent value="certifications">
          <div className="bg-card rounded-lg border">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="font-semibold text-foreground flex items-center gap-2"><ShieldCheck size={16} /> Certifications</h2>
              <Dialog open={certDialogOpen} onOpenChange={setCertDialogOpen}>
                <DialogTrigger asChild><Button size="sm" className="gap-1.5"><Plus size={14} /> Add Certification</Button></DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader><DialogTitle>Add Certification</DialogTitle></DialogHeader>
                  <div className="space-y-3 pt-2">
                    <div className="space-y-1.5"><Label>Certification Name *</Label><Input value={newCert.certification_name} onChange={(e) => setNewCert({ ...newCert, certification_name: e.target.value })} placeholder="e.g. HVAC Level 3" /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label>Issuing Authority</Label><Input value={newCert.issuing_authority} onChange={(e) => setNewCert({ ...newCert, issuing_authority: e.target.value })} placeholder="e.g. ASHRAE" /></div>
                      <div className="space-y-1.5"><Label>Cert Number</Label><Input value={newCert.certification_number} onChange={(e) => setNewCert({ ...newCert, certification_number: e.target.value })} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label>Issue Date</Label><Input type="date" value={newCert.issue_date} onChange={(e) => setNewCert({ ...newCert, issue_date: e.target.value })} /></div>
                      <div className="space-y-1.5"><Label>Expiry Date</Label><Input type="date" value={newCert.expiry_date} onChange={(e) => setNewCert({ ...newCert, expiry_date: e.target.value })} /></div>
                    </div>
                    <div className="space-y-1.5"><Label>Notes</Label><Input value={newCert.notes} onChange={(e) => setNewCert({ ...newCert, notes: e.target.value })} /></div>
                    <Button onClick={() => addCert.mutate()} className="w-full" disabled={!newCert.certification_name || addCert.isPending}>{addCert.isPending ? "Adding..." : "Add Certification"}</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            {certifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No certifications added yet.</div>
            ) : (
              <div className="divide-y">
                {certifications.map((cert: any) => {
                  const isExpired = cert.expiry_date && new Date(cert.expiry_date) < new Date();
                  const isExpiringSoon = cert.expiry_date && !isExpired && new Date(cert.expiry_date) < new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
                  return (
                    <div key={cert.id} className="px-5 py-4 flex items-start justify-between group">
                      <div>
                        <div className="font-medium text-sm text-foreground flex items-center gap-2">
                          <ShieldCheck size={14} className={isExpired ? "text-destructive" : "text-[hsl(var(--success))]"} />
                          {cert.certification_name}
                          {isExpired && <span className="status-badge status-critical text-[10px]">Expired</span>}
                          {isExpiringSoon && <span className="status-badge status-progress text-[10px]">Expiring Soon</span>}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-x-3">
                          {cert.issuing_authority && <span>Issued by: {cert.issuing_authority}</span>}
                          {cert.certification_number && <span>#{cert.certification_number}</span>}
                          {cert.issue_date && <span>From: {cert.issue_date}</span>}
                          {cert.expiry_date && <span>Expires: {cert.expiry_date}</span>}
                        </div>
                        {cert.notes && <div className="text-xs text-muted-foreground mt-1">{cert.notes}</div>}
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => deleteCert.mutate(cert.id)}>
                        <Trash2 size={14} className="text-destructive" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="financials">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div className="stat-card">
              <div className="text-xs text-muted-foreground mb-1">Revenue Generated (Invoices)</div>
              <div className="text-2xl font-bold text-[hsl(var(--success))]">₹{totalRevenue.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1">{invoices.length} invoices</div>
            </div>
            <div className="stat-card">
              <div className="text-xs text-muted-foreground mb-1">Total Expenses</div>
              <div className="text-2xl font-bold text-destructive">₹{totalExpenses.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1">{expenses.length} expense claims</div>
            </div>
          </div>

          {/* Expenses list */}
          <div className="bg-card rounded-lg border mb-4">
            <div className="px-5 py-3 border-b font-semibold text-sm text-foreground flex items-center gap-2"><DollarSign size={14} /> Expenses</div>
            {expenses.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">No expenses</div>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/50">
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Date</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Category</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Description</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Amount</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Status</th>
                </tr></thead>
                <tbody>{expenses.slice(0, 20).map((e: any) => (
                  <tr key={e.id} className="border-b last:border-0">
                    <td className="py-2 px-4 text-xs text-muted-foreground">{format(new Date(e.submitted_at), "MMM d, yy")}</td>
                    <td className="py-2 px-4 text-xs">{e.category}</td>
                    <td className="py-2 px-4 text-xs text-muted-foreground truncate max-w-[200px]">{e.description}</td>
                    <td className="py-2 px-4 text-xs font-medium">₹{Number(e.amount).toLocaleString()}</td>
                    <td className="py-2 px-4"><span className={`status-badge ${e.status === "Approved" ? "status-resolved" : e.status === "Rejected" ? "status-critical" : "status-progress"}`}>{e.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>

          {/* Invoices list */}
          <div className="bg-card rounded-lg border">
            <div className="px-5 py-3 border-b font-semibold text-sm text-foreground flex items-center gap-2"><FileText size={14} /> Invoices (Revenue)</div>
            {invoices.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">No invoices linked</div>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-muted/50">
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Invoice</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Customer</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Total</th>
                  <th className="text-left py-2 px-4 font-medium text-muted-foreground text-xs">Status</th>
                </tr></thead>
                <tbody>{invoices.slice(0, 20).map((i: any) => (
                  <tr key={i.id} className="border-b last:border-0">
                    <td className="py-2 px-4 font-mono text-primary text-xs">{i.invoice_number}</td>
                    <td className="py-2 px-4 text-xs">{i.customer_name}</td>
                    <td className="py-2 px-4 text-xs font-medium">₹{Number(i.total).toLocaleString()}</td>
                    <td className="py-2 px-4"><span className={`status-badge ${i.status === "Paid" ? "status-resolved" : i.status === "Sent" ? "status-progress" : "status-open"}`}>{i.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
