// Teacher email address for read-only Teacher View access.
// Must stay synchronized with isTeacher() in firestore.rules.
export const TEACHER_EMAIL = 'Dustinkevin2006@gmail.com';

export function isTeacherEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === TEACHER_EMAIL.toLowerCase();
}
