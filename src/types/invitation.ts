export interface InvitationContent {
  schemaVersion: number;
  theme: {
    primaryColor: string;
    backgroundColor: string;
  };
  cover: {
    subtitle: string;
    coupleNames: string;
    openingMessage: string;
  };
  event: {
    title: string;
    dateText: string;
    timeText: string;
    locationName: string;
    locationAddress: string;
  };
}

export const DEFAULT_INVITATION_JSON: InvitationContent = {
  schemaVersion: 1,
  theme: {
    primaryColor: "#7c2d12",
    backgroundColor: "#fffbeb",
  },
  cover: {
    subtitle: "Undangan Pernikahan",
    coupleNames: "Budi & Ani",
    openingMessage:
      "Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara kami.",
  },
  event: {
    title: "Akad & Resepsi",
    dateText: "Minggu, 14 Februari 2027",
    timeText: "09.00 WIB – Selesai",
    locationName: "Gedung Serbaguna Harmoni",
    locationAddress: "Jl. Merdeka No. 10, Jakarta",
  },
};
