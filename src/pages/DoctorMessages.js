import { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export default function DoctorMessages() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingPatients, setLoadingPatients] = useState(true);

  // Ref for auto‑scrolling
  const messagesEndRef = useRef(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load list of patients
  useEffect(() => {
    const fetchPatients = async () => {
      setLoadingPatients(true);
      const { data, error } = await supabase
        .from('patients')
        .select('id, user:profiles(id, full_name)')
        .order('full_name', { foreignTable: 'profiles' });
      if (error) console.error('Error fetching patients:', error);
      else setPatients(data || []);
      setLoadingPatients(false);
    };
    fetchPatients();
  }, []);

  // Load messages when a patient is selected
  useEffect(() => {
    if (!selectedPatient) return;

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${selectedPatient.user.id}),` +
          `and(sender_id.eq.${selectedPatient.user.id},receiver_id.eq.${user.id})`
        )
        .order('created_at', { ascending: true });

      if (error) console.error('Error loading messages:', error);
      else setMessages(data || []);
    };
    loadMessages();

    // Real‑time subscription for incoming messages
    const subscription = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          // Only add if it belongs to the selected conversation
          if (payload.new.sender_id === selectedPatient.user.id) {
            setMessages((prev) => [...prev, payload.new]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [selectedPatient, user.id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedPatient) return;

    const { error } = await supabase.from('messages').insert([
      {
        sender_id: user.id,
        receiver_id: selectedPatient.user.id,
        content: newMessage,
      },
    ]);

    if (error) {
      alert('Failed to send message: ' + error.message);
    } else {
      // Optimistically add the message to the UI
      const tempMessage = {
        id: Date.now(), // temporary unique key
        sender_id: user.id,
        receiver_id: selectedPatient.user.id,
        content: newMessage,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, tempMessage]);
      setNewMessage('');
    }
  };

  return (
    <div className="container mt-4">
      <div className="row g-4">
        {/* Patient list sidebar */}
        <div className="col-md-4">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-0 pt-3 pb-0">
              <h4 className="fw-semibold mb-0">
                <i className="bi bi-people me-2 text-primary"></i>
                Your Patients
              </h4>
            </div>
            <div className="card-body p-0">
              {loadingPatients ? (
                <div className="d-flex justify-content-center p-4">
                  <div className="spinner-border spinner-border-sm text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : patients.length === 0 ? (
                <div className="text-center text-muted p-4">
                  <i className="bi bi-person-slash display-6"></i>
                  <p className="mt-2 mb-0">No patients found.</p>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {patients.map((p) => (
                    <li
                      key={p.id}
                      className={`list-group-item list-group-item-action d-flex align-items-center ${
                        selectedPatient?.id === p.id ? 'active bg-primary text-white' : ''
                      }`}
                      onClick={() => setSelectedPatient(p)}
                      style={{ cursor: 'pointer' }}
                    >
                      <i className={`bi bi-person-circle me-2 ${selectedPatient?.id === p.id ? 'text-white' : 'text-primary'}`}></i>
                      <span className="fw-medium">{p.user?.full_name || 'Unknown'}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Message area */}
        <div className="col-md-8">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-0 pt-3 pb-0 d-flex align-items-center">
              {selectedPatient ? (
                <>
                  <i className="bi bi-chat-dots fs-4 me-2 text-primary"></i>
                  <h4 className="fw-semibold mb-0">Chat with {selectedPatient.user?.full_name}</h4>
                </>
              ) : (
                <h4 className="fw-semibold mb-0 text-muted">
                  <i className="bi bi-chat me-2"></i>
                  Messages
                </h4>
              )}
            </div>
            <div className="card-body">
              {selectedPatient ? (
                <>
                  <div
                    className="border rounded-3 p-3 mb-3 bg-light"
                    style={{ height: '400px', overflowY: 'auto' }}
                  >
                    {messages.length === 0 ? (
                      <div className="text-center text-muted mt-5">
                        <i className="bi bi-chat-square-text display-6"></i>
                        <p className="mt-2">No messages yet. Start the conversation!</p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMe = msg.sender_id === user.id;
                        return (
                          <div
                            key={msg.id}
                            className={`d-flex mb-3 ${isMe ? 'justify-content-end' : 'justify-content-start'}`}
                          >
                            <div
                              className={`p-3 rounded-3 shadow-sm ${
                                isMe
                                  ? 'bg-primary text-white'
                                  : 'bg-white border'
                              }`}
                              style={{ maxWidth: '70%' }}
                            >
                              <p className="mb-1">{msg.content}</p>
                              <small className={`d-block ${isMe ? 'text-white-50' : 'text-muted'}`}>
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </small>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                  <form onSubmit={sendMessage} className="d-flex">
                    <input
                      type="text"
                      className="form-control me-2 rounded-pill"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      aria-label="New message"
                    />
                    <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={!newMessage.trim()}>
                      <i className="bi bi-send me-1"></i>
                      Send
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center text-muted py-5">
                  <i className="bi bi-arrow-left-circle display-1"></i>
                  <p className="mt-3 fs-5">Select a patient from the list to start messaging</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}