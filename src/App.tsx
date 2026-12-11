import { useEffect } from 'react'
import { Route, BrowserRouter, Routes } from 'react-router-dom'
import LoginGate from './components/LoginGate'
import { purgeExpiredDeletedSites } from './db/locations'
import { purgeExpiredDeletedProjects } from './db/projects'
import AllInventory from './screens/AllInventory'
import BulletinBoard from './screens/BulletinBoard'
import CountingTools from './screens/CountingTools'
import CreateInventoryTransfer from './screens/CreateInventoryTransfer'
import CustomerCount from './screens/CustomerCount'
import GenerateInventoryCustomerSheet from './screens/GenerateInventoryCustomerSheet'
import GenerateLocationCustomerSheet from './screens/GenerateLocationCustomerSheet'
import GenerateQuoteCustomerSheet from './screens/GenerateQuoteCustomerSheet'
import GenerateSalesQuote from './screens/GenerateSalesQuote'
import InactiveLocations from './screens/InactiveLocations'
import InactiveProjects from './screens/InactiveProjects'
import ItemPhotos from './screens/ItemPhotos'
import LocationDetail from './screens/LocationDetail'
import LocationsList from './screens/LocationsList'
import NewBillOfLading from './screens/NewBillOfLading'
import NewItem from './screens/NewItem'
import Procurement from './screens/Procurement'
import ProjectDetail from './screens/ProjectDetail'
import ProjectImages from './screens/ProjectImages'
import ProjectsList from './screens/ProjectsList'
import RecentlyDeleted from './screens/RecentlyDeleted'
import RecentlyDeletedProjects from './screens/RecentlyDeletedProjects'
import RecountEntry from './screens/RecountEntry'
import RecountNewItem from './screens/RecountNewItem'
import RecountReview from './screens/RecountReview'
import SalesDashboard from './screens/SalesDashboard'
import SalesOrdersList from './screens/SalesOrdersList'
import SelectSoItemsForBol from './screens/SelectSoItemsForBol'
import SharedItemView from './screens/SharedItemView'
import StandingRacking from './screens/StandingRacking'
import StandingRackingDetail from './screens/StandingRackingDetail'
import StandingRackingNewItem from './screens/StandingRackingNewItem'
import StandingRackingProjectImages from './screens/StandingRackingProjectImages'
import UnloadingTrucks from './screens/UnloadingTrucks'
import ViewBillOfLading from './screens/ViewBillOfLading'
import ViewInventoryTransfer from './screens/ViewInventoryTransfer'
import ViewMaterialNeed from './screens/ViewMaterialNeed'
import ViewSalesOrder from './screens/ViewSalesOrder'
import ViewSalesQuote from './screens/ViewSalesQuote'
import './App.css'

// Everything that requires a logged-in session lives here, behind
// LoginGate. This is a separate component (rather than LoginGate wrapping
// the top-level router directly) so the public /share route below can sit
// outside it entirely — LoginGate's session check never even mounts for a
// /share visit.
function GatedApp() {
  return (
    <LoginGate>
      <img src="/conesco-logo.png" alt="Conesco" className="app-logo" />
      <Routes>
        <Route path="/" element={<LocationsList />} />
        <Route path="/all-inventory" element={<AllInventory />} />
        <Route path="/all-inventory/customer-sheet" element={<GenerateInventoryCustomerSheet />} />
        <Route path="/procurement" element={<Procurement />} />
        <Route path="/sales-orders" element={<SalesOrdersList />} />
        <Route path="/inventory-transfers/new" element={<CreateInventoryTransfer />} />
        <Route path="/inventory-transfers/:transferId" element={<ViewInventoryTransfer />} />
        <Route path="/sales-dashboard" element={<SalesDashboard />} />
        <Route path="/projects" element={<ProjectsList />} />
        <Route path="/bulletin-board" element={<BulletinBoard />} />
        <Route path="/counting-tools" element={<CountingTools />} />
        <Route path="/counting-tools/customer-count" element={<CustomerCount />} />
        <Route path="/counting-tools/unloading-trucks" element={<UnloadingTrucks />} />
        <Route path="/counting-tools/standing-racking" element={<StandingRacking />} />
        <Route path="/counting-tools/standing-racking/:countId" element={<StandingRackingDetail />} />
        <Route path="/counting-tools/standing-racking/:countId/items/new" element={<StandingRackingNewItem />} />
        <Route
          path="/counting-tools/standing-racking/:countId/project-images"
          element={<StandingRackingProjectImages />}
        />
        <Route path="/sales-quotes/:quoteId" element={<ViewSalesQuote />} />
        <Route path="/sales-quotes/:quoteId/generate" element={<GenerateSalesQuote />} />
        <Route path="/sales-quotes/:quoteId/customer-sheet" element={<GenerateQuoteCustomerSheet />} />
        <Route path="/inactive-locations" element={<InactiveLocations />} />
        <Route path="/recently-deleted" element={<RecentlyDeleted />} />
        <Route path="/inactive-projects" element={<InactiveProjects />} />
        <Route path="/recently-deleted-projects" element={<RecentlyDeletedProjects />} />
        <Route path="/projects/:projectId" element={<ProjectDetail />} />
        <Route path="/projects/:projectId/material-needs/:needId" element={<ViewMaterialNeed />} />
        <Route path="/projects/:projectId/inventory" element={<AllInventory />} />
        <Route path="/locations/:siteId" element={<LocationDetail />} />
        <Route path="/locations/:siteId/items/new" element={<NewItem />} />
        <Route path="/locations/:siteId/recounts/:recountId" element={<RecountEntry />} />
        <Route path="/locations/:siteId/recounts/:recountId/items/new" element={<RecountNewItem />} />
        <Route path="/locations/:siteId/recounts/:recountId/review" element={<RecountReview />} />
        <Route path="/locations/:siteId/bol/new" element={<NewBillOfLading />} />
        <Route path="/locations/:siteId/bol/from-sales-orders" element={<SelectSoItemsForBol />} />
        <Route path="/locations/:siteId/bol/:bolId" element={<ViewBillOfLading />} />
        <Route path="/locations/:siteId/customer-sheet/new" element={<GenerateLocationCustomerSheet />} />
        <Route path="/locations/:siteId/photos" element={<ItemPhotos />} />
        <Route path="/locations/:siteId/project-images" element={<ProjectImages />} />
        <Route path="/locations/:siteId/sales-orders/:soNumber" element={<ViewSalesOrder />} />
      </Routes>
    </LoginGate>
  )
}

function App() {
  useEffect(() => {
    function blockNumberInputWheel(e: WheelEvent) {
      if (e.target instanceof HTMLInputElement && e.target.type === 'number') {
        e.preventDefault()
      }
    }
    document.addEventListener('wheel', blockNumberInputWheel, { passive: false })
    return () => document.removeEventListener('wheel', blockNumberInputWheel)
  }, [])

  useEffect(() => {
    purgeExpiredDeletedSites()
    purgeExpiredDeletedProjects()
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/share/:itemType/:ids" element={<SharedItemView />} />
        <Route path="*" element={<GatedApp />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
