import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export default function PatientMessages() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Fetch list of doctors (profiles with role = 'doctor')
  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'doctor')
        .order('full_name');
      if (error) console.error('Error fetching doctors:', error);
      else setDoctors(data || []);
      setLoadingDoctors(false);
    };
    fetchDoctors();
  }, []);

  // Load messages when a doctor is selected
  useEffect(() => {
    if (!selectedDoctor) return;

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${selectedDoctor.id}),` +
          `and(sender_id.eq.${selectedDoctor.id},receiver_id.eq.${user.id})`
        )
        .order('created_at', { ascending: true });

      if (error) console.error('Error loading messages:', error);
      else setMessages(data || []);
    };
    loadMessages();

    // Real‑time subscription for new messages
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
          if (payload.new.sender_id === selectedDoctor.id) {
            setMessages((prev) => [...prev, payload.new]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [selectedDoctor, user.id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedDoctor) return;

    const { error } = await supabase.from('messages').insert([
      {
        sender_id: user.id,
        receiver_id: selectedDoctor.id,
        content: newMessage,
      },
    ]);

    if (error) {
      alert('Failed to send message: ' + error.message);
    } else {
      setNewMessage('');
      // Optimistically add the message to the UI
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(), // temporary ID
          sender_id: user.id,
          receiver_id: selectedDoctor.id,
          content: newMessage,
          created_at: new Date().toISOString(),
        },
      ]);
    }
  };

  return (
    <div className="container mt-4">
      <div className="row g-4">
        {/* Doctor list sidebar */}
        <div className="col-md-4">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-0 pt-3 pb-0">
              <h4 className="fw-semibold mb-0">
                <i className="bi bi-people me-2 text-primary"></i>
                Your Doctors
              </h4>
            </div>
            <div className="card-body p-0">
              {loadingDoctors ? (
                <div className="d-flex justify-content-center p-4">
                  <div className="spinner-border spinner-border-sm text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : doctors.length === 0 ? (
                <div className="text-center text-muted p-4">
                  <i className="bi bi-person-slash display-6"></i>
                  <p className="mt-2 mb-0">No doctors available.</p>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {doctors.map((doc) => (
                    <li
                      key={doc.id}
                      className={`list-group-item list-group-item-action d-flex align-items-center ${
                        selectedDoctor?.id === doc.id ? 'active bg-primary text-white' : ''
                      }`}
                      onClick={() => setSelectedDoctor(doc)}
                      style={{ cursor: 'pointer' }}
                    >
                      <i className={`bi bi-person-circle me-2 ${selectedDoctor?.id === doc.id ? 'text-white' : 'text-primary'}`}></i>
                      <span className="fw-medium">Dr. {doc.full_name}</span>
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
              {selectedDoctor ? (
                <>
                  <i className="bi bi-chat-dots fs-4 me-2 text-primary"></i>
                  <h4 className="fw-semibold mb-0">Chat with Dr. {selectedDoctor.full_name}</h4>
                </>
              ) : (
                <h4 className="fw-semibold mb-0 text-muted">
                  <i className="bi bi-chat me-2"></i>
                  Messages
                </h4>
              )}
            </div>
            <div className="card-body">
              {selectedDoctor ? (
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
                  <p className="mt-3 fs-5">Select a doctor from the list to start messaging</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}