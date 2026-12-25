import { type KebijakanItem, type PanduanPemulaData, rowId } from "@/features/content/model";

type VerticalGroup = "sport" | "wellness" | "clinic" | "default";

const GROUP_LABEL: Record<VerticalGroup, string> = {
  sport: "Olahraga",
  wellness: "Wellness",
  clinic: "Klinik",
  default: "Umum",
};

function detectGroup(vertical?: string): VerticalGroup {
  const v = (vertical ?? "").toLowerCase();
  if (/padel|futsal|badminton|tennis|tenis|basket|sport|olahraga|gym|fitness|minisoccer/.test(v)) {
    return "sport";
  }
  if (
    /pilates|yoga|spa|wellness|massage|pijat|studio|meditasi|salon|barber|beauty|kecantikan/.test(v)
  ) {
    return "wellness";
  }
  if (/klinik|clinic|dokter|doctor|gigi|dental|medis|fisioterapi|kesehatan|health/.test(v)) {
    return "clinic";
  }
  return "default";
}

export function getVerticalPresetLabel(vertical?: string): string {
  return GROUP_LABEL[detectGroup(vertical)];
}

export function defaultKebijakanFor(vertical?: string): KebijakanItem[] {
  const group = detectGroup(vertical);
  const rows: { judul: string; isi: string }[] =
    group === "sport"
      ? [
          {
            judul: "Reschedule gratis H-1",
            isi: "Perubahan jadwal dapat dilakukan maksimal 12 jam sebelum waktu main selama slot pengganti masih tersedia.",
          },
          {
            judul: "Kedatangan & check-in",
            isi: "Mohon tiba 10–15 menit lebih awal untuk registrasi dan persiapan perlengkapan. Keterlambatan tidak menambah durasi sesi.",
          },
          {
            judul: "Pembatalan & cuaca",
            isi: "Pembatalan mendadak tidak dapat dikembalikan. Untuk lapangan outdoor, jadwal dapat dipindahkan bila hujan deras.",
          },
        ]
      : group === "wellness"
        ? [
            {
              judul: "Reschedule minimal 12 jam sebelumnya",
              isi: "Ubah jadwal dengan mudah maksimal 12 jam sebelum sesi dimulai agar kuota bisa diberikan ke peserta lain.",
            },
            {
              judul: "Datang lebih awal",
              isi: "Disarankan hadir 10 menit sebelum kelas dimulai agar punya waktu persiapan dan berganti pakaian.",
            },
            {
              judul: "Keterlambatan & pembatalan",
              isi: "Toleransi keterlambatan maksimal 10 menit demi kenyamanan peserta lain. Pembatalan kurang dari 12 jam tidak dapat direfund.",
            },
          ]
        : group === "clinic"
          ? [
              {
                judul: "Konfirmasi & kedatangan",
                isi: "Mohon tiba 15 menit sebelum jadwal konsultasi untuk verifikasi data dan rekam medis awal.",
              },
              {
                judul: "Perubahan jadwal",
                isi: "Reschedule dapat dilakukan maksimal 6 jam sebelum jadwal melalui tautan booking atau admin.",
              },
              {
                judul: "Tidak hadir (no-show)",
                isi: "Bila berhalangan hadir tanpa konfirmasi, slot akan dilepas dan biaya administrasi tidak dapat dikembalikan.",
              },
            ]
          : [
              {
                judul: "Perubahan jadwal (reschedule)",
                isi: "Jadwal dapat diubah maksimal 12 jam sebelum sesi dimulai selama slot pengganti masih tersedia.",
              },
              {
                judul: "Kedatangan tepat waktu",
                isi: "Mohon tiba 10 menit lebih awal untuk proses check-in. Durasi sesi mengikuti jadwal yang dipesan.",
              },
              {
                judul: "Pembatalan booking",
                isi: "Hubungi admin jika ada keadaan darurat. Pembatalan di luar batas waktu tidak dapat dikembalikan.",
              },
            ];

  return rows.map((r, i) => ({
    id: rowId("kbj"),
    nomor: String(i + 1),
    judul: r.judul,
    isi: r.isi,
  }));
}

export function defaultPanduanFor(vertical?: string): PanduanPemulaData {
  const group = detectGroup(vertical);
  const preset =
    group === "sport"
      ? {
          eyebrow: "Baru pertama kali?",
          judul: "3 langkah mudah langsung main",
          langkah: [
            {
              judul: "Pilih lapangan & jam",
              deskripsi: "Cek ketersediaan slot real-time dan pilih durasi bermain yang kamu mau.",
            },
            {
              judul: "Konfirmasi & bayar",
              deskripsi: "Lengkapi data singkat lalu selesaikan pembayaran secara instan.",
            },
            {
              judul: "Datang & check-in",
              deskripsi: "Tunjukkan tiket QR di meja resepsionis 10 menit sebelum main.",
            },
          ],
          keamanan: [
            "Slot langsung terkunci setelah pembayaran terverifikasi",
            "Tiket & pengingat jadwal dikirim otomatis",
          ],
        }
      : group === "wellness"
        ? {
            eyebrow: "Baru pertama kali?",
            judul: "3 langkah mudah ikut sesi",
            langkah: [
              {
                judul: "Pilih kelas & jadwal",
                deskripsi: "Temukan sesi yang sesuai level dan waktu luangmu.",
              },
              {
                judul: "Kunci slotmu",
                deskripsi: "Isi data singkat dan selesaikan pembayaran dengan aman.",
              },
              {
                judul: "Hadir lebih rileks",
                deskripsi: "Datang 10 menit lebih awal, tim kami siap membantu persiapanmu.",
              },
            ],
            keamanan: [
              "Kuota kelas otomatis terkonfirmasi",
              "Pembayaran aman tanpa perlu chat manual",
            ],
          }
        : group === "clinic"
          ? {
              eyebrow: "Pasien baru?",
              judul: "Alur booking konsultasi",
              langkah: [
                {
                  judul: "Pilih layanan & dokter",
                  deskripsi: "Tentukan jenis pemeriksaan dan waktu kunjungan yang tersedia.",
                },
                {
                  judul: "Lengkapi data pasien",
                  deskripsi: "Data dirimu dijaga aman dan mempercepat proses pendaftaran.",
                },
                {
                  judul: "Datang sesuai jadwal",
                  deskripsi: "Tunjukkan bukti booking di resepsionis 15 menit sebelum sesi.",
                },
              ],
              keamanan: [
                "Data pasien tersimpan terenkripsi",
                "Jadwal terkonfirmasi tanpa perlu antre lama",
              ],
            }
          : {
              eyebrow: "Baru pertama kali?",
              judul: "3 langkah mudah booking",
              langkah: [
                {
                  judul: "Pilih layanan & waktu",
                  deskripsi: "Lihat jadwal tersedia secara real-time lalu pilih slot favoritmu.",
                },
                {
                  judul: "Isi data & bayar",
                  deskripsi: "Proses cepat dalam hitungan detik tanpa perlu daftar ribet.",
                },
                {
                  judul: "Check-in & nikmati sesi",
                  deskripsi: "Tunjukkan kode booking saat tiba di lokasi.",
                },
              ],
              keamanan: [
                "Pembayaran terverifikasi otomatis",
                "Reschedule aman sesuai kebijakan kami",
              ],
            };

  return {
    eyebrow: preset.eyebrow,
    judul: preset.judul,
    langkah: preset.langkah.map((l, i) => ({
      id: rowId("lng"),
      nomor: String(i + 1),
      judul: l.judul,
      deskripsi: l.deskripsi,
    })),
    keamanan: preset.keamanan,
  };
}
