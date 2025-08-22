export default function TestPage() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white'
    }}>
      <div style={{
        textAlign: 'center',
        padding: '2rem',
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '1rem',
        backdropFilter: 'blur(10px)'
      }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>Style Test</h1>
        <p>If you can see this with styles, inline CSS works!</p>
        
        <div className="mt-8 p-4 bg-blue-500 text-white rounded-lg">
          This should have Tailwind styles (blue background)
        </div>
        
        <div style={{ marginTop: '2rem' }}>
          <div className="text-gradient" style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            Gradient Text Test
          </div>
        </div>
      </div>
    </div>
  );
}