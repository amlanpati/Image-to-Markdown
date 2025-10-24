import React, { useState } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css'; // Import KaTeX CSS
import './App.css';

// This is the API endpoint our backend is running on
const API_URL = "http://127.0.0.1:8000";

function App() {
  // --- State Variables ---
  const [selectedFile, setSelectedFile] = useState(null); // The image/pdf file to upload
  const [markdown, setMarkdown] = useState(""); // The raw markdown text from the API
  const [isLoading, setIsLoading] = useState(false); // For showing a loading message
  const [error, setError] = useState(null); // For showing any API errors

  // --- Event Handlers ---

  // Handles file selection from the input
  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
  };

  // Handles the "Upload & Process" button click
  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a file first.");
      return;
    }

    // Reset state
    setIsLoading(true);
    setError(null);
    setMarkdown("");

    // Create form data to send the file
    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      // Make the API call to our backend's /process-image endpoint
      // (This will now receive the mock response)
      const response = await axios.post(
        `${API_URL}/api/v1/process-image`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      // Success! Save the markdown text from the response
      setMarkdown(response.data.markdown);

    } catch (err) {
      // Handle errors (e.g., backend is down)
      setError("Failed to process file. Is the backend server running?");
      console.error(err);
    } finally {
      // Always stop loading
      setIsLoading(false);
    }
  };

  // Handles changes in the editor textarea
  const handleEditorChange = (event) => {
    setMarkdown(event.target.value);
  };

  // Handles the "Download" button click
  const handleDownload = async () => {
    if (!markdown) {
      setError("There is no text to download.");
      return;
    }

    setError(null);

    try {
      // Make the API call to our backend's /convert-document endpoint
      const response = await axios.post(
        `${API_URL}/api/v1/convert-document`,
        { markdown_text: markdown }, // Send the *current* markdown text
        { responseType: 'blob' } // Tell axios to expect a file back
      );

      // Create a temporary link to trigger the file download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      // This filename comes from our backend's FileResponse
      link.setAttribute('download', 'converted_document.docx');
      document.body.appendChild(link);
      link.click();
      link.remove(); // Clean up

    } catch (err) {
      setError("Failed to convert document.");
      console.error(err);
    }
  };

  // --- Render ---

  // Pre-process markdown for KaTeX preview (convert \\( to $)
  const processedMarkdownForPreview = markdown
    .replaceAll('\\\\(', '$') // Replace literal string '\\(' with '$'
    .replaceAll('\\\\)', '$') // Replace literal string '\\)' with '$'
    .replaceAll('\\\\[', '$$') // Replace literal string '\\[' with '$$'
    .replaceAll('\\\\]', '$$'); // Replace literal string '\\]' with '$$'

  return (
    <div className="App">
      <header className="App-header">
        <h1>Image-to-Markup Converter</h1>
      </header>

      <div className="main-content">

        {/* --- UPLOAD SECTION --- */}
        <div className="card">
          <h2>Step 1: Upload File</h2>
          <input type="file" onChange={handleFileChange} accept="image/*,application/pdf"/> {/* Accept images and PDFs */}
          <button onClick={handleUpload} disabled={isLoading}>
            {isLoading ? "Processing..." : "Upload & Process"}
          </button>
          {error && <p className="error-message">{error}</p>}
        </div>

        {/* --- EDITOR & PREVIEW SECTION --- */}
        {markdown && (
          <>
            <div className="card">
              <h2>Step 2: Edit & Preview</h2>
              <div className="editor-container">

                {/* The Markdown Editor (shows raw markdown) */}
                <textarea
                  className="editor"
                  value={markdown}
                  onChange={handleEditorChange}
                />

                {/* The Live Preview (shows processed markdown) */}
                <div className="preview">
                  <ReactMarkdown
                    children={processedMarkdownForPreview}
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                  />
                </div>

              </div>
            </div>

            {/* --- DOWNLOAD SECTION --- */}
            <div className="card">
              <h2>Step 3: Download</h2>
              <button onClick={handleDownload}>
                Download as .docx
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;