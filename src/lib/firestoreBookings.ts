import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from './firebase';
import type { BookingStatus } from '../utils/bookingValidation';
import type { AdminBookingItem } from '../components/GoogleSheetsLeadPanel';

export interface FirestoreBookingPayload {
  id: string;
  referenceId: string;
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function toIsoTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export async function saveBookingToFirestore(
  booking: FirestoreBookingPayload,
  ownerUid: string
): Promise<void> {
  if (!VALID_ID_REGEX.test(booking.id) || !VALID_ID_REGEX.test(ownerUid)) {
    return;
  }
  const docPath = `bookings/${booking.id}`;
  try {
    await setDoc(doc(db, 'bookings', booking.id), {
      referenceId: booking.referenceId.slice(0, 24),
      name: booking.name.trim().slice(0, 80),
      phone: booking.phone.trim().slice(0, 10),
      village: booking.village.trim().slice(0, 80),
      course: booking.course.trim().slice(0, 120),
      batch: booking.batch.trim().slice(0, 80),
      status: 'new',
      ownerUid,
      syncedToSheetAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export function subscribeAdminFirestoreBookings(
  onBookings: (items: AdminBookingItem[]) => void
): Unsubscribe {
  const path = 'bookings';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AdminBookingItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          referenceId: String(data.referenceId ?? ''),
          name: String(data.name ?? ''),
          phone: String(data.phone ?? ''),
          village: String(data.village ?? ''),
          course: String(data.course ?? ''),
          batch: String(data.batch ?? ''),
          status: (data.status as BookingStatus) || 'new',
          createdAt: toIsoTimestamp(data.createdAt),
          syncedToSheetAt:
            typeof data.syncedToSheetAt === 'string' ? data.syncedToSheetAt : null,
        };
      });
      onBookings(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateFirestoreBookingStatus(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
  if (!VALID_ID_REGEX.test(bookingId)) return;
  const docPath = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function markFirestoreBookingsSynced(
  bookingIds: string[],
  syncedAtIso: string
): Promise<void> {
  const safeTime = syncedAtIso.slice(0, 40);
  for (const id of bookingIds) {
    if (!VALID_ID_REGEX.test(id)) continue;
    const docPath = `bookings/${id}`;
    try {
      await updateDoc(doc(db, 'bookings', id), {
        syncedToSheetAt: safeTime,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }
}

export async function deleteFirestoreBooking(bookingId: string): Promise<void> {
  if (!VALID_ID_REGEX.test(bookingId)) return;
  const docPath = `bookings/${bookingId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function getSheetsSettingsFromFirestore(): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
} | null> {
  const docPath = 'settings/sheets';
  try {
    const snap = await getDoc(doc(db, 'settings', 'sheets'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      spreadsheetId: String(data.spreadsheetId ?? ''),
      spreadsheetTitle: String(data.spreadsheetTitle ?? ''),
      sheetName: String(data.sheetName ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveSheetsSettingsToFirestore(
  uid: string,
  config: { spreadsheetId: string; spreadsheetTitle: string; sheetName: string }
): Promise<void> {
  if (!VALID_ID_REGEX.test(uid) || !VALID_ID_REGEX.test(config.spreadsheetId)) {
    return;
  }
  const docPath = 'settings/sheets';
  try {
    await setDoc(doc(db, 'settings', 'sheets'), {
      spreadsheetId: config.spreadsheetId.slice(0, 120),
      spreadsheetTitle: config.spreadsheetTitle.trim().slice(0, 120) || 'Student Leads',
      sheetName: config.sheetName.trim().slice(0, 80) || 'Student Leads',
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
