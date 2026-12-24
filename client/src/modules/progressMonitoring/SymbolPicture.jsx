import { useState } from 'react';

export default function SymbolPicture({ image, emoji }) {
  const [failed, setFailed] = useState(false);

  if (!image || failed) {
    return <span className="pm-picture" aria-hidden="true">{emoji || '•'}</span>;
  }
  return <img className="pm-picture" src={image} alt="" onError={() => setFailed(true)} />;
}