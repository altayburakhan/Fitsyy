export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  plan: 'basic' | 'standard' | 'premium';
  status: 'active' | 'inactive' | 'frozen';
  joinDate: string;
  renewalDate: string;
  avatar?: string;
  age: number;
  gender: 'male' | 'female';
  attendanceThisMonth: number;
}

export interface Staff {
  id: string;
  name: string;
  role: 'trainer' | 'receptionist' | 'manager' | 'cleaner';
  email: string;
  phone: string;
  schedule: string[];
  salary: number;
  joinDate: string;
  status: 'active' | 'inactive';
  avatar?: string;
}

export interface ClassEvent {
  id: string;
  title: string;
  trainer: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  enrolled: number;
  room: string;
  type: 'yoga' | 'pilates' | 'cardio' | 'strength' | 'boxing' | 'spinning' | 'zumba';
  color: string;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod?: string;
}

export interface AppNotification {
  id: string;
  type: 'member_join' | 'payment';
  title: string;
  message: string | null;
  read: boolean;
  createdAt: string;
}

export interface Equipment {
  id: string;
  name: string;
  category: 'cardio' | 'strength' | 'free_weights' | 'accessory' | 'other';
  quantity: number;
  status: 'active' | 'maintenance' | 'broken';
  location: string;
  purchaseDate: string;
  notes: string;
}

export interface Court {
  id: string;
  name: string;
  sportType: 'tennis' | 'basketball' | 'football' | 'volleyball' | 'padel' | 'badminton' | 'other';
  status: 'active' | 'maintenance';
  hourlyRate: number;
}

export interface CourtBooking {
  id: string;
  courtId: string;
  customerName: string;
  memberId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  status: 'confirmed' | 'cancelled';
}
