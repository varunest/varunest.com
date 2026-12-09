// Facts here come from public/resume.pdf only. Do not add anything the résumé does not say.
export interface Role {
  title: string;
  company: string;
  href?: string;
  start?: string;
  end?: string;
  location?: string;
  points: string[];
}

/** Newest first. */
export const ROLES: Role[] = [
  { title: "Staff Engineer", company: "Uber", points: [] },
  {
    title: "Co-Founder & CTO",
    company: "Videoder",
    start: "2016",
    end: "2020",
    location: "Chandigarh, India",
    points: [
      "Grew the Android app to 3M daily active users and around 100K new users a day.",
      "Built crowdsourced localization with volunteers, taking the app to 44 languages.",
      "Created the first HLS downloader in the Android space, stitching encrypted streams back together.",
      "Built the Node.js backend behind it; NGINX load balancing serves over 1500 requests/second.",
    ],
  },
  {
    title: "Software Development Engineer",
    company: "Zomato",
    start: "2015",
    end: "2016",
    location: "Gurgaon, India",
    points: [
      "Published 30+ releases of the consumer Android app, including a complete redesign, and managed its Android team.",
      "Wrote an image-processing module from scratch and open-sourced it as AndroidPhotoFilters.",
      "Single-handedly built v0 of the Deals Android app.",
      "Doubled the uptime of the Services app through battery optimizations.",
    ],
  },
  {
    title: "Software Development Intern",
    company: "Zscaler",
    start: "2015",
    location: "Chandigarh, India",
    points: [
      "Wrote a Python CI script that builds the project and uploads it to AWS, or mails the error log.",
      "Worked on the UI of the Zscaler Application and SecureAgent.",
      "Developed a common logging library.",
      "Worked on over-the-air distribution of applications.",
    ],
  },
];

export const SKILLS: { group: string; items: string[] }[] = [
  {
    group: "Development",
    items: [
      "Android", "Kotlin", "Java", "JavaScript", "Node.js", "Express", "React", "HTML/CSS",
      "Python", "MySQL", "Redis", "Linux", "DevOps", "Testing",
    ],
  },
  {
    group: "Management",
    items: ["Sprint planning", "Continuous integration", "Team building", "Agile development", "Quality assurance"],
  },
  {
    group: "Design",
    items: ["UI/UX design", "Wireframing", "Rapid prototyping", "Sketch", "Photoshop"],
  },
];

export const EDUCATION = {
  degree: "B.E. Computer Science",
  school: "University Institute of Engineering & Technology, Panjab University",
  years: "2011–2015",
  location: "Chandigarh, India",
};

export const HIGHLIGHTS: string[] = [
  "Co-founded Videoder",
  "Initiated Zomato's first open-source contribution, AndroidPhotoFilters",
  "Selected for JENESYS 2011",
];
