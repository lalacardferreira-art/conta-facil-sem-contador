import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { profileQuery, toTaxProfile } from "@/lib/finance";
import { formatAmountInput, formatBRL, parseBRL } from "@/lib/format";
import {
  MEI_ACTIVITY_LABEL,
  meiDasBreakdown,
  SIMPLES_ANNEX_LABEL,
  type MeiActivity,
  type Regime,
  type SimplesAnnex,
} from "@/lib/tax";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/empresa")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
  head: () => ({
    meta: [
      { title: "Minha empresa — Calcula Pronto" },
      { name: "description", content: "Nome da empresa e regime de impostos." },
      { property: "og:title", content: "Minha empresa — Calcula Pronto" },
      { property: "og:description", content: "Configure o nome e o regime de impostos da empresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Empresa,
});

const schema = z.object({
  company_name: z.string().trim().min(1, "Informe o nome da empresa").max(100),
  regime: z.enum(["mei", "simples"]),
  mei_activity: z.enum(["comercio", "servicos", "ambos"]),
  simples_annex: z.enum(["I", "II", "III", "V"]),
  mei_das: z.number().positive().max(10_000).nullable(),
});

function Empresa() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const queryClient = useQueryClient();
  const tp = toTaxProfile(profile);
  const [name, setName] = useState(profile.company_name);
  const [regime, setRegime] = useState<Regime>(tp.regime);
  const [activity, setActivity] = useState<MeiActivity>(tp.meiActivity);
  const [annex, setAnnex] = useState<SimplesAnnex>(tp.simplesAnnex);
  const [das, setDas] = useState(tp.meiDas != null ? formatAmountInput(tp.meiDas) : "");

  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const { error } = await supabase.from("profiles").update(values).eq("id", profile.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Dados da empresa salvos");
    },
    onError: () => toast.error("Não foi possível salvar. Tente de novo."),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dasValue = das.trim() ? parseBRL(das) : null;
    if (das.trim() && (dasValue == null || dasValue <= 0)) {
      toast.error("Valor do DAS inválido");
      return;
    }
    const parsed = schema.safeParse({
      company_name: name,
      regime,
      mei_activity: activity,
      simples_annex: annex,
      mei_das: dasValue,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os campos");
      return;
    }
    save.mutate(parsed.data);
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Minha empresa</h1>
        <p className="text-sm text-muted-foreground">
          Usamos esses dados para estimar o seu imposto.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5 rounded-3xl border bg-card p-5 shadow-card sm:p-6">
        <div className="space-y-1.5">
          <Label htmlFor="company">Nome da empresa</Label>
          <Input
            id="company"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <Label>Tipo de empresa</Label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "mei", title: "MEI", sub: "Fatura até R$ 81 mil/ano" },
                { id: "simples", title: "Simples Nacional", sub: "ME ou EPP" },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setRegime(o.id)}
                aria-pressed={regime === o.id}
                className={cn(
                  "rounded-2xl border-2 p-3 text-left transition-colors",
                  regime === o.id
                    ? "border-primary bg-accent"
                    : "border-border hover:bg-muted",
                )}
              >
                <span className="block font-semibold">{o.title}</span>
                <span className="block text-xs text-muted-foreground">{o.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {regime === "mei" ? (
          <>
            <div className="space-y-1.5">
              <Label>O que a empresa faz</Label>
              <Select value={activity} onValueChange={(v) => v && setActivity(v as MeiActivity)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(MEI_ACTIVITY_LABEL) as MeiActivity[]).map((a) => (
                    <SelectItem key={a} value={a}>
                      {MEI_ACTIVITY_LABEL[a]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="das">Valor da sua guia DAS (opcional)</Label>
              <Input
                id="das"
                inputMode="decimal"
                placeholder={formatAmountInput(meiDasBreakdown(activity).total)}
                value={das}
                onChange={(e) => setDas(e.target.value)}
                className="num h-11 rounded-xl"
              />
              <p className="text-xs text-muted-foreground">
                Deixe em branco para usar nossa estimativa de{" "}
                {formatBRL(meiDasBreakdown(activity).total)} por mês.
              </p>
            </div>
          </>
        ) : (
          <div className="space-y-1.5">
            <Label>Anexo do Simples</Label>
            <Select value={annex} onValueChange={(v) => v && setAnnex(v as SimplesAnnex)}>
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SIMPLES_ANNEX_LABEL) as SimplesAnnex[]).map((a) => (
                  <SelectItem key={a} value={a}>
                    {SIMPLES_ANNEX_LABEL[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Não sabe? Comércio costuma ser Anexo I e a maioria dos serviços, Anexo III.
            </p>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Salvar
        </Button>
      </form>
    </div>
  );
}
