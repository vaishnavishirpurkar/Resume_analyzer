import React, { useState } from 'react';
import axios from 'axios';
import { Upload, CheckCircle2, AlertTriangle, Lightbulb, BookOpen, Loader2 } from 'lucide-react';

const ResumeUpload = () => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError('');
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) {
            setError('Please select a PDF file first.');
            return;
        }

        const formData = new FormData();
        formData.append('resume', file);

        setLoading(true);
        setError('');
        setReport(null);

        try {
            // बैकएंड API को कॉल करना
            const response = await axios.post('http://localhost:5000/api/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setReport(response.data);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Something went wrong with the resume analysis. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>AI Resume Analyzer</h1>
                <p style={styles.subtitle}>Scan your resume with AI and identify skill gaps.</p>
            </header>

            {/* अपलोड फॉर्म */}
            <form onSubmit={handleUpload} style={styles.uploadCard}>
                <div style={styles.dropZone}>
                    <Upload size={40} color="#6366f1" style={{ marginBottom: '12px' }} />
                    <input 
                        type="file" 
                        accept=".pdf" 
                        onChange={handleFileChange} 
                        style={styles.fileInput} 
                        id="resume-file"
                    />
                    <label htmlFor="resume-file" style={styles.fileLabel}>
                        {file ? file.name : 'Select your resume PDF file here'}
                    </label>
                </div>
                
                {error && <p style={styles.errorText}>{error}</p>}

                <button type="submit" disabled={loading} style={styles.button}>
                    {loading ? (
                        <>
                            <Loader2 className="spinner" size={18} style={{ marginRight: '8px' }} />
                            AI is scanning...
                        </>
                    ) : 'Analyze Resume'}
                </button>
            </form>

            {/* एनालिसिस रिपोर्ट डिस्प्ले */}
            {report && (
                <div style={styles.reportContainer}>
                    <h2 style={styles.reportTitle}>📊 Analysis Report: {report.fileName}</h2>
                    
                    <div style={styles.grid}>
                        {/* 1. Extracted Skills */}
                        <div style={styles.card}>
                            <div style={{...styles.cardHeader, color: '#10b981'}}>
                                <CheckCircle2 size={20} style={{ marginRight: '8px' }} />
                                <h3>Extracted Skills</h3>
                            </div>
                            <div style={styles.tagContainer}>
                                {report.extractedSkills?.map((skill, i) => (
                                    <span key={i} style={{...styles.tag, backgroundColor: '#e6f4ea', color: '#137333'}}>{skill}</span>
                                ))}
                            </div>
                        </div>

                        {/* 2. Missing Skills */}
                        <div style={styles.card}>
                            <div style={{...styles.cardHeader, color: '#f59e0b'}}>
                                <AlertTriangle size={20} style={{ marginRight: '8px' }} />
                                <h3>Missing Skills</h3>
                            </div>
                            <div style={styles.tagContainer}>
                                {report.missingSkills?.map((skill, i) => (
                                    <span key={i} style={{...styles.tag, backgroundColor: '#fef3c7', color: '#b45309'}}>{skill}</span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 3. Suggestions */}
                    <div style={styles.fullCard}>
                        <div style={{...styles.cardHeader, color: '#3b82f6'}}>
                            <Lightbulb size={20} style={{ marginRight: '8px' }} />
                            <h3>Improvement Suggestions</h3>
                        </div>
                        <p style={styles.textParagraph}>{report.suggestions}</p>
                    </div>

                    {/* 4. Recommended Courses */}
                    <div style={styles.fullCard}>
                        <div style={{...styles.cardHeader, color: '#8b5cf6'}}>
                            <BookOpen size={20} style={{ marginRight: '8px' }} />
                            <h3>Recommended Technologies & Courses</h3>
                        </div>
                        <ul style={styles.list}>
                            {report.recommendedCourses?.map((course, i) => (
                                <li key={i} style={styles.listItem}>{course}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles = {
    container: { maxWidth: '900px', margin: '0 auto', padding: '40px 20px', fontFamily: '"Inter", sans-serif', color: '#1f2937' },
    header: { textAlign: 'center', marginBottom: '40px' },
    title: { fontSize: '2.5rem', fontWeight: '800', color: '#111827', marginBottom: '8px', letterSpacing: '-0.05em' },
    subtitle: { fontSize: '1.1rem', color: '#6b7280' },
    uploadCard: { backgroundColor: '#ffffff', borderRadius: '16px', padding: '30px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03)', border: '1px solid #f3f4f6', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '40px' },
    dropZone: { width: '100%', border: '2px dashed #e5e7eb', borderRadius: '12px', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', backgroundColor: '#f9fafb', transition: 'all 0.2s ease', position: 'relative' },
    fileInput: { position: 'absolute', width: '100%', height: '100%', opacity: 0, cursor: 'pointer', top: 0, left: 0 },
    fileLabel: { fontWeight: '600', color: '#4f46e5', textAlign: 'center' },
    button: { marginTop: '20px', width: '100%', maxWidth: '250px', padding: '12px 24px', backgroundColor: '#4f46e5', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    errorText: { color: '#dc2626', marginTop: '12px', fontWeight: '500', fontSize: '0.9rem' },
    reportContainer: { animation: 'fadeIn 0.5s ease' },
    reportTitle: { fontSize: '1.5rem', fontWeight: '700', marginBottom: '24px', color: '#111827' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '20px' },
    card: { backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #f3f4f6' },
    fullCard: { backgroundColor: '#fff', padding: '24px', borderRadius: '16px', border: '1px solid #f3f4f6', marginBottom: '20px' },
    cardHeader: { display: 'flex', alignItems: 'center', marginBottom: '16px', fontWeight: '600', fontSize: '1.1rem' },
    tagContainer: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
    tag: { padding: '6px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '600' },
    textParagraph: { color: '#4b5563', lineHeight: '1.6', fontSize: '0.95rem', whiteSpace: 'pre-line' },
    list: { paddingLeft: '20px', color: '#4b5563', lineHeight: '1.6' },
    listItem: { marginBottom: '8px', fontSize: '0.95rem' }
};

export default ResumeUpload;