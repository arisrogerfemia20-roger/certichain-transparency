import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { STUDENTS, useCertificates, type CertStatus } from "@/lib/certificates";

const schema = z.object({
  recipient: z.string().trim().min(1, "Nama penerima wajib diisi.").max(100, "Nama maksimal 100 karakter."),
  code: z
    .string()
    .trim()
    .min(1, "Kode sertifikat wajib diisi.")
    .max(30, "Kode maksimal 30 karakter.")
    .regex(/^[A-Za-z0-9-]+$/, "Kode hanya boleh huruf, angka, dan tanda hubung (-)."),
  program: z.string().trim().max(120).optional(),
});

type Errors = Partial<Record<"recipient" | "code", string>>;

const selectCls =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AddCertificateForm() {
  const { add, exists, certificates } = useCertificates();
  const [recipient, setRecipient] = useState("");
  const [code, setCode] = useState("");
  const [program, setProgram] = useState("");
  const [studentId, setStudentId] = useState(STUDENTS[0]!.id);
  const [status, setStatus] = useState<CertStatus>("Valid");
  const [errors, setErrors] = useState<Errors>({});

  const suggest = () => `CERT-${String(certificates.length + 1).padStart(3, "0")}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ recipient, code, program });
    const next: Errors = {};
    if (!parsed.success) {
      for (const i of parsed.error.issues) {
        const k = i.path[0] as keyof Errors;
        if (!next[k]) next[k] = i.message;
      }
    }
    if (!next.code && exists(code)) next.code = `Kode "${code.trim().toUpperCase()}" sudah digunakan. Gunakan kode lain.`;
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Periksa kembali form", { description: "Ada field yang belum valid." });
      return;
    }
    add({
      id: code,
      recipient: recipient.trim(),
      studentId,
      program: program.trim() || "Bantuan Pendidikan Umum",
      institution: "Universitas Nusantara (Dummy)",
      issuedAt: new Date().toISOString().slice(0, 10),
      status,
    });
    toast.success("Sertifikat berhasil ditambahkan", { description: `${code.trim().toUpperCase()} tercatat di ${"Solana Devnet Simulation"}.` });
    setRecipient(""); setCode(""); setProgram("");
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="recipient">Nama penerima <span className="text-destructive">*</span></Label>
        <Input id="recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Contoh: Mahasiswa Contoh D"
          aria-invalid={!!errors.recipient} className={errors.recipient ? "border-destructive" : ""} />
        {errors.recipient && <p className="text-xs font-medium text-destructive">{errors.recipient}</p>}
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="code">Kode sertifikat <span className="text-destructive">*</span></Label>
          <button type="button" onClick={() => setCode(suggest())} className="text-xs font-medium text-primary hover:underline">Buat otomatis</button>
        </div>
        <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CERT-011"
          aria-invalid={!!errors.code} className={"font-mono " + (errors.code ? "border-destructive" : "")} />
        {errors.code && <p className="text-xs font-medium text-destructive">{errors.code}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="program">Program bantuan</Label>
        <Input id="program" value={program} onChange={(e) => setProgram(e.target.value)} placeholder="Beasiswa Prestasi" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="student">Akun mahasiswa</Label>
          <select id="student" className={selectCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {STUDENTS.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <select id="status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as CertStatus)}>
            <option>Valid</option><option>Pending</option><option>Rejected</option>
          </select>
        </div>
      </div>
      <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Tambah sertifikat</Button>
      <p className="text-[11px] text-muted-foreground">Data dummy untuk simulasi. CertiChain tidak pernah meminta private key atau seed phrase.</p>
    </form>
  );
}
