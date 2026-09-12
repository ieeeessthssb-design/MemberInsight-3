// Synthetic member data, shaped to match the fields in the project's
// "DB Schema" doc (member_id, name, year, specialty, skills, ...).
// engagement_score is included on each member because the search UI
// needs it client-side to compute an engagement level.
export const mockMembers = [
  {
    member_id: "a1b2c3d4-0001",
    name: "Yassine Trabelsi",
    year: "2nd year",
    specialty: "CS",
    skills: ["React", "Node.js", "Figma"],
    engagement_score: 8.5,
  },
  {
    member_id: "a1b2c3d4-0002",
    name: "Mariem Gharbi",
    year: "3rd year",
    specialty: "EE",
    skills: ["ESP32", "C++", "PCB design"],
    engagement_score: 6.0,
  },
  {
    member_id: "a1b2c3d4-0003",
    name: "Ahmed Sassi",
    year: "1st year",
    specialty: "CS",
    skills: ["Python", "Pandas"],
    engagement_score: 2.5,
  },
  {
    member_id: "a1b2c3d4-0004",
    name: "Nour Chaabane",
    year: "2nd year",
    specialty: "CS",
    skills: ["FastAPI", "PostgreSQL", "React"],
    engagement_score: 9.0,
  },
  {
    member_id: "a1b2c3d4-0005",
    name: "Youssef Meddeb",
    year: "3rd year",
    specialty: "Telecom",
    skills: ["LangChain", "ChromaDB"],
    engagement_score: 4.5,
  },
  {
    member_id: "a1b2c3d4-0006",
    name: "Salma Yahyaoui",
    year: "1st year",
    specialty: "EE",
    skills: ["Arduino", "Figma"],
    engagement_score: 0,
  },
  {
    member_id: "a1b2c3d4-0007",
    name: "Amine Rezgui",
    year: "2nd year",
    specialty: "CS",
    skills: ["React", "Recharts"],
    engagement_score: 7.0,
  },
];