// Secretariat and organising team. Add a photo path under /public/team/ when ready.

export type Member = { name: string; role: string; photo?: string };

export const secretariat: Member[] = [
  { name: "Lianne John", role: "President", photo: "/team/president.webp" },
  { name: "Nirupama Menon", role: "Vice President, Head of Operations", photo: "/team/vp-operations.webp" },
  { name: "Raam Arvind", role: "Vice President, Head of R&D", photo: "/team/raam-arvind.webp" },
  { name: "Karthik Manoj", role: "Secretary", photo: "/team/secretary.webp" },
  { name: "Dhyan Ishwar Shaji", role: "Joint Secretary", photo: "/team/joint-secretary.webp" },
];

export const advisors: Member[] = [
  { name: "Meenakshi Mathur", role: "Faculty Advisor", photo: "/team/faculty-advisor.webp" },
];
