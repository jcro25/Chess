const PIECES = {
  wk: '♔',
  wq: '♕',
  wr: '♖',
  wb: '♗',
  wn: '♘',
  wp: '♙',
  bk: '♚',
  bq: '♛',
  br: '♜',
  bb: '♝',
  bn: '♞',
  bp: '♟',
}

function ChessBoard({
  game,
  orientation,
  selectedSquare,
  legalMoves,
  onSquareClick,
}) {
  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const files = orientation === 'w'
    ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
  const destinations = new Set(legalMoves.map((move) => move.to))

  return (
    <div className="board-frame">
      <div className="chess-board" role="grid" aria-label="Chess board">
        {ranks.flatMap((rank) =>
          files.map((file, fileIndex) => {
            const square = `${file}${rank}`
            const piece = game.get(square)
            const isDark = (file.charCodeAt(0) - 97 + rank) % 2 === 1
            const isSelected = selectedSquare === square
            const isLegalTarget = destinations.has(square)

            return (
              <button
                className={[
                  'square',
                  isDark ? 'square-dark' : 'square-light',
                  isSelected ? 'square-selected' : '',
                  isLegalTarget ? 'square-target' : '',
                ].filter(Boolean).join(' ')}
                type="button"
                role="gridcell"
                key={square}
                aria-label={`${square}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
                onClick={() => onSquareClick(square)}
              >
                {fileIndex === 0 && <span className="rank-label">{rank}</span>}
                {rank === (orientation === 'w' ? 1 : 8) && (
                  <span className="file-label">{file}</span>
                )}
                {piece && (
                  <span
                    className={`chess-piece ${piece.color === 'w' ? 'piece-white' : 'piece-black'}`}
                    aria-hidden="true"
                  >
                    {PIECES[`${piece.color}${piece.type}`]}
                  </span>
                )}
                {isLegalTarget && !piece && <span className="move-dot" aria-hidden="true" />}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}

export default ChessBoard