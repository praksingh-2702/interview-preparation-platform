import React from 'react';
import Brand from './Brand';
import { clearSession } from '../services/session';

/**
 * Last line of defence: if any screen throws while rendering, show a way out instead of a blank page.
 * "Start over" clears a possibly broken saved session, which fixes most stuck states.
 */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        // Shows up in the browser console, which is what a friend can screenshot for us.
        console.error('FreakCode crashed:', error, info?.componentStack);
    }

    startOver = () => {
        clearSession();
        try { window.sessionStorage.clear(); } catch { /* ignore */ }
        window.location.assign('/');
    };

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <div className="auth-page">
                <div className="auth-card crash-card" role="alert">
                    <Brand as="h1" className="auth-brand" />
                    <h2 className="auth-step-title">This page stopped working</h2>
                    <p className="field-hint">
                        Reload to try again. If it keeps happening, start over: you'll be logged out, and your
                        progress stays saved.
                    </p>
                    <div className="crash-actions">
                        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                            Reload
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={this.startOver}>
                            Start over
                        </button>
                    </div>
                    <p className="crash-detail">Error: {String(this.state.error?.message || this.state.error)}</p>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
