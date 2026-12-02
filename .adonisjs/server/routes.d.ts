import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'landing': { paramsTuple?: []; params?: {} }
    'calendars.index': { paramsTuple?: []; params?: {} }
    'calendars.create': { paramsTuple?: []; params?: {} }
    'calendars.store': { paramsTuple?: []; params?: {} }
    'calendars.lookup': { paramsTuple?: []; params?: {} }
    'preview': { paramsTuple?: []; params?: {} }
    'calendars.feed': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'legacyFeed': { paramsTuple?: []; params?: {} }
    'calendars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calendars.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calendars.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calendars.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  GET: {
    'landing': { paramsTuple?: []; params?: {} }
    'calendars.index': { paramsTuple?: []; params?: {} }
    'calendars.create': { paramsTuple?: []; params?: {} }
    'calendars.lookup': { paramsTuple?: []; params?: {} }
    'calendars.feed': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'legacyFeed': { paramsTuple?: []; params?: {} }
    'calendars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calendars.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  HEAD: {
    'landing': { paramsTuple?: []; params?: {} }
    'calendars.index': { paramsTuple?: []; params?: {} }
    'calendars.create': { paramsTuple?: []; params?: {} }
    'calendars.lookup': { paramsTuple?: []; params?: {} }
    'calendars.feed': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'legacyFeed': { paramsTuple?: []; params?: {} }
    'calendars.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'calendars.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'calendars.store': { paramsTuple?: []; params?: {} }
    'preview': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'calendars.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'calendars.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}