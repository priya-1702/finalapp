import * as SecureStore from 'expo-secure-store';

export const STUDENT_NAME_KEY = 'examscribe.student.display_name.v1';

export interface StudentProfile {
  displayName: string;
}

export interface StudentProfileStore {
  load(): Promise<StudentProfile | null>;
  save(profile: StudentProfile): Promise<void>;
  clear(): Promise<void>;
}

export class SecureStoreStudentProfileStore implements StudentProfileStore {
  async load(): Promise<StudentProfile | null> {
    const displayName = await SecureStore.getItemAsync(STUDENT_NAME_KEY);
    if (!displayName || displayName.trim().length === 0) return null;
    return { displayName };
  }

  async save(profile: StudentProfile): Promise<void> {
    await SecureStore.setItemAsync(STUDENT_NAME_KEY, profile.displayName);
  }

  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(STUDENT_NAME_KEY);
  }
}

export const studentProfileStore = new SecureStoreStudentProfileStore();
