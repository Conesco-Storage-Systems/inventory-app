import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { countNewBulletinActivity } from '../db/bulletinBoard'
import { getBulletinBoardLastSeenAt } from '../state/bulletinBoardSeen'
import { useRole } from '../state/RoleContext'

// Shared by every top-level page's tab bar (LocationsList, ProjectsList,
// SalesDashboard) so the notification count only has one implementation.
export default function BulletinBoardNavLink() {
  const { permissions } = useRole()
  const newCount =
    useLiveQuery(() => countNewBulletinActivity(getBulletinBoardLastSeenAt()), []) ?? 0

  if (!permissions.viewBulletinBoard) return null

  return (
    <Link className="tab-nav-link tab-nav-link--with-badge" to="/bulletin-board">
      Bulletin Board
      {newCount > 0 && <span className="tab-nav-badge">{newCount > 99 ? '99+' : newCount}</span>}
    </Link>
  )
}
