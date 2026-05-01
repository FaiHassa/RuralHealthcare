import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export default function MedicalRecordUpload({ patientId, onUploadComplete }) {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !patientId) return;

    setUploading(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${patientId}/${Date.now()}.${fileExt}`;

    // Upload file to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('medical-records')
      .upload(fileName, file);

    if (uploadError) {
      alert('Upload failed: ' + uploadError.message);
      setUploading(false);
      return;
    }

    // Insert record into medical_records table
    const { error: insertError } = await supabase
      .from('medical_records')
      .insert([
        {
          patient_id: patientId,
          uploaded_by: user.id,
          file_path: fileName,
          description: description || 'Medical record',
        },
      ]);

    if (insertError) {
      alert('Failed to save record: ' + insertError.message);
      // Optionally delete the uploaded file
      await supabase.storage.from('medical-records').remove([fileName]);
    } else {
      alert('Upload successful!');
      setFile(null);
      setDescription('');
      if (onUploadComplete) onUploadComplete();
    }
    setUploading(false);
  };

  return (
    <form onSubmit={handleUpload} className="p-3 bg-light rounded-3 border">
      <div className="mb-3">
        <label htmlFor="file" className="form-label fw-medium">
          <i className="bi bi-file-earmark me-1"></i>Choose file
        </label>
        <input
          type="file"
          className="form-control"
          id="file"
          onChange={handleFileChange}
          required
        />
        <div className="form-text text-muted">Upload any medical document (PDF, image, etc.)</div>
      </div>
      <div className="mb-3">
        <label htmlFor="description" className="form-label fw-medium">
          <i className="bi bi-pencil me-1"></i>Description
        </label>
        <input
          type="text"
          className="form-control"
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., X-ray, Lab report"
        />
      </div>
      <button
        type="submit"
        className="btn btn-primary"
        disabled={uploading || !file}
      >
        {uploading ? (
          <>
            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
            Uploading...
          </>
        ) : (
          <>
            <i className="bi bi-cloud-upload me-1"></i>Upload
          </>
        )}
      </button>
    </form>
  );
}