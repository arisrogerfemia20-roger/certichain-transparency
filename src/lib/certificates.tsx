import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CertStatus = "Valid" | "Pending" | "Rejected";

export interface Certificate {
  id: string; // certificate code e.g. CERT-001
  recipient: string;
  studentId: string;
  program: string;
  institution: string;
  issuedAt: string; // ISO date
  status: CertStatus;
}

export const NETWORK = "Solana Devnet Simulation";

/** Deterministic dummy hash derived from the code — NOT a real blockchain hash. */
export function dummyHash(code: string): string {
  let out = "";
  let h = 2166136261;
  for (let round = 0; round < 8; round++) {
    for (const ch of code + round) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619) >>> 0;
    }
    out += h.toString(16).padStart(8, "0");
  }
  return "0x" + out;
}

export const STUDENTS = [
  { id: "MHS-2024-01", name: "Mahasiswa Contoh A" },
  { id: "MHS-2024-02", name: "Mahasiswa Contoh B" },
  { id: "MHS-2024-03", name: "Mahasiswa Contoh C" },
];

const seed: Certificate[] = [
  ["CERT-001", 0, "Beasiswa Prestasi Akademik", "Universitas Nusantara (Dummy)", "2026-01-12", "Valid"],
  ["CERT-002", 1, "Bantuan UKT Semester Ganjil", "Politeknik Harapan (Dummy)", "2026-02-03", "Valid"],
  ["CERT-003", 2, "KIP Kuliah Tahap 1", "Institut Teknologi Fiktif", "2026-02-21", "Pending"],
  ["CERT-004", 0, "Hibah Riset Mahasiswa", "Universitas Nusantara (Dummy)", "2026-03-15", "Valid"],
  ["CERT-005", 1, "Bantuan Perangkat Belajar", "Politeknik Harapan (Dummy)", "2026-04-02", "Rejected"],
  ["CERT-006", 2, "Beasiswa Daerah Terpencil", "Institut Teknologi Fiktif", "2026-05-09", "Valid"],
  ["CERT-007", 0, "KIP Kuliah Tahap 2", "Universitas Nusantara (Dummy)", "2026-06-18", "Pending"],
  ["CERT-008", 1, "Beasiswa Kompetisi Nasional", "Politeknik Harapan (Dummy)", "2026-07-07", "Valid"],
  ["CERT-009", 2, "Bantuan Biaya Hidup", "Institut Teknologi Fiktif", "2026-08-22", "Valid"],
  ["CERT-010", 0, "Bantuan Magang Industri", "Universitas Nusantara (Dummy)", "2026-09-10", "Valid"],
].map(([id, s, program, institution, issuedAt, status]) => ({
  id: id as string,
  recipient: STUDENTS[s as number]!.name,
  studentId: STUDENTS[s as number]!.id,
  program: program as string,
  institution: institution as string,
  issuedAt: issuedAt as string,
  status: status as CertStatus,
}));

interface Store {
  certificates: Certificate[];
  add: (c: Certificate) => void;
  find: (code: string) => Certificate | undefined;
  exists: (code: string) => boolean;
}

const Ctx = createContext<Store | null>(null);
const KEY = "certichain-certs-v1";

export function CertificateProvider({ children }: { children: ReactNode }) {
  const [certificates, setCerts] = useState<Certificate[]>(seed);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setCerts(JSON.parse(raw));
    } catch {}
  }, []);

  const persist = (list: Certificate[]) => {
    setCerts(list);
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
  };

  const norm = (c: string) => c.trim().toUpperCase();
  const find = (code: string) => certificates.find((c) => c.id.toUpperCase() === norm(code));

  return (
    <Ctx.Provider
      value={{
        certificates,
        add: (c) => persist([{ ...c, id: norm(c.id) }, ...certificates]),
        find,
        exists: (code) => !!find(code),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useCertificates() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useCertificates must be inside CertificateProvider");
  return s;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
