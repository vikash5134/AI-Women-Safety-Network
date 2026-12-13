/**
 * Custom hook — emergency contacts CRUD with loading/error state.
 * Replaces inline useEffect+axios in ContactsPage.
 */
import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

export interface Contact {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  notify_sms: boolean;
  notify_email: boolean;
}

interface UseContactsReturn {
  contacts: Contact[];
  loading: boolean;
  error: string | null;
  reload: () => void;
  add: (data: Omit<Contact, 'id' | 'notify_sms' | 'notify_email'>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function useContacts(): UseContactsReturn {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<Contact[]>('/api/contacts');
      setContacts(data);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async (formData: Omit<Contact, 'id' | 'notify_sms' | 'notify_email'>) => {
    await api.post('/api/contacts', formData);
    await load();
  };

  const remove = async (id: string) => {
    await api.delete(`/api/contacts/${id}`);
    setContacts(prev => prev.filter(c => c.id !== id));
  };

  return { contacts, loading, error, reload: load, add, remove };
}
