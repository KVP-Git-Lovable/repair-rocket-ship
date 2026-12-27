import { Link } from "react-router-dom";
import { Users, Shield, GitBranch, KeyRound, Settings as SettingsIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import FieldServiceRules from "@/components/field/FieldServiceRules";

const sections = [
  {
    title: "User Management",
    description: "Manage users, roles, hierarchy and permission sets",
    items: [
      { to: "/settings/users", icon: Users, label: "Users", desc: "Manage user accounts and assignments" },
      { to: "/settings/roles", icon: Shield, label: "User Roles", desc: "Define roles and responsibilities" },
      { to: "/settings/hierarchy", icon: GitBranch, label: "User Hierarchy", desc: "Org chart and reporting lines" },
      { to: "/settings/permissions", icon: KeyRound, label: "Permission Sets", desc: "Module-level access per role" },
    ],
  },
];

export default function SettingsHome() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <SettingsIcon className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-muted-foreground">Configure platform-wide preferences and access control</p>
        </div>
      </div>

      <FieldServiceRules />

      {sections.map((s) => (
        <div key={s.title} className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <p className="text-sm text-muted-foreground">{s.description}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {s.items.map((it) => (
              <Link key={it.to} to={it.to} className="block group">
                <Card className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/30">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <it.icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base">{it.label}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{it.desc}</CardDescription>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
