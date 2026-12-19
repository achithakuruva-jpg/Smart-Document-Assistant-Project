import { useState } from 'react'
import './Auth.css'

function Auth({ onLoginSuccess }) {
    const [isLogin, setIsLogin] = useState(true)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        setMessage('Please wait...')

        const url = isLogin
            ? 'http://localhost:8081/api/users/login'
            : 'http://localhost:8081/api/users/register'

        const data = isLogin
            ? { email, password }
            : { name, email, password }

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            })

            const responseText = await response.text()

            let result
            try {
                result = JSON.parse(responseText)
            } catch {
                result = responseText
            }

            if (!response.ok) {
                setMessage(
                    typeof result === 'string'
                        ? result
                        : 'Login or registration failed'
                )
                return
            }

            if (isLogin) {
                if (result && result.token) {
                    onLoginSuccess(result.token)
                } else {
                    setMessage('Login response did not contain a token.')
                }
            } else {
                setMessage('Registration successful! Please login.')
                setIsLogin(true)
                setPassword('')
            }

        } catch (error) {
            setMessage('Cannot connect to the server.')
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">

                <h1>Smart Document Assistant</h1>

                <h2>{isLogin ? 'Login' : 'Create Account'}</h2>

                <p>
                    {isLogin
                        ? 'Welcome back! Please login to continue.'
                        : 'Register to manage your documents securely.'}
                </p>

                <form onSubmit={handleSubmit}>

                    {!isLogin && (
                        <input
                            type="text"
                            placeholder="Full Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    )}

                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit">
                        {isLogin ? 'Login' : 'Register'}
                    </button>

                </form>

                {message && <p>{message}</p>}

                <p className="switch-auth">
                    {isLogin
                        ? "Don't have an account?"
                        : 'Already have an account?'}

                    <span onClick={() => {
                        setIsLogin(!isLogin)
                        setMessage('')
                    }}>
                        {isLogin ? ' Register' : ' Login'}
                    </span>
                </p>

            </div>
        </div>
    )
}

export default Auth