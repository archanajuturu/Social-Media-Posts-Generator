import React from 'react'
import { useState } from 'react'
import { generateSocialPosts } from '../utils/gemini'
import './HomePage.css'

function HomePage() {
    const [formData, setformData] = useState({ rawText: '', platform: [] })
    const [posts, setPosts] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [rawResponse, setRawResponse] = useState(null)

    async function ContactGemini() {
        setError(null)
        setLoading(true)
        try {
            const apiKey = import.meta.env.VITE_GEMINI_KEY || ''
            const result = await generateSocialPosts(formData, apiKey)
            if (Array.isArray(result)) {
                setPosts(result)
                setRawResponse(null)
            } else {
                setPosts(result.posts || null)
                setRawResponse(result.rawResponse || null)
            }
        } catch (err) {
            console.error('Error calling Gemini utility:', err)
            setError(err.message || 'Unknown error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="home-page">
            <div className="home-card">
                <div className="home-header">
                    <div className="home-title">Social Media Post Generator</div>
                    <div className="small">Generate platform-ready posts</div>
                </div>
                <form onSubmit={e => e.preventDefault()}>
                <h3>Enter Raw Text</h3>
                <textarea
                    name="rawText"
                    id="rawText"
                    rows={10}
                    cols={80}
                    onChange={e => setformData({ ...formData, rawText: e.target.value })}
                    value={formData.rawText}
                />

                <h3>Platform</h3>
                <div className="platforms">
                    {['LinkedIn', 'Instagram', 'Twitter'].map(p => (
                        <div key={p}>
                        <input
                            type="checkbox"
                            name="platform"
                            id={p}
                            value={p}
                            checked={formData.platform.includes(p)}
                            onChange={e => {
                                if (e.target.checked) setformData({ ...formData, platform: [...formData.platform, e.target.value] })
                                else setformData({ ...formData, platform: formData.platform.filter(item => item !== e.target.value) })
                            }}
                        />
                        <span>{p}</span>
                    </div>
                    ))}
                </div>

                <div style={{ marginTop: 12 }}>
                    <button className="btn" type='button' onClick={ContactGemini} disabled={loading || !formData.rawText || formData.platform.length === 0}>
                        {loading ? 'Generating...' : 'Contact Gemini API'}
                    </button>
                </div>
                </form>

                <section className="results">
                    <h2>Generated Posts</h2>
                    {error && <div style={{ color: 'red' }}>Error: {error}</div>}
                    {!posts && !loading && <div className="small">No posts generated yet.</div>}
                    {rawResponse && (
                        <div className="raw-response">
                            <strong>Raw model response (for debugging):</strong>
                            <pre>{rawResponse}</pre>
                        </div>
                    )}
                    {posts && (
                        <div>
                            {posts.map((p, idx) => (
                                <div key={idx} className="post-card">
                                    <strong>{p.platform}</strong>
                                    <p>{p.post}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}

export default HomePage
