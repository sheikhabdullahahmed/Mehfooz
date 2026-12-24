export type BloodGroup = "A+" | "B+" | "O+" | "AB+" | "A−" | "B−" | "O−" | "AB−";

export const BLOOD_GROUPS: BloodGroup[] = ["A+", "B+", "O+", "AB+", "A−", "B−", "O−", "AB−"];

// Backend "A-" bhejta aur leta hai, screens par "A−" (asli minus) dikhta hai.
export const showGroup = (group: string) => group.replace("-", "−") as BloodGroup;
export const sendGroup = (group: BloodGroup) => group.replace("−", "-");
