sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/m/library",

	"sap/ui/export/Spreadsheet",
	"../modules/TableSortFilterPopup",
 	"../../controls/sheetjs/xlsx",
	"sap/ui/core/routing/History",
 	"../modules/Base"	
], function (Controller, JSONModel, Fragment, Filter, FilterOperator, MessageBox, MessageToast, mobileLibrary,
	Spreadsheet, TableSortFilterPopup, xlsx, History, Base) {
	"use strict";
	var URLHelper = mobileLibrary.URLHelper;
	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.configurationGuide.ConfigurationTable", {
		tableSortFilter: TableSortFilterPopup,
		onInit: function () {
			this.getView().setModel(new JSONModel({
				processTableList: [],
				r3Vis: false
			}), "valueCaptureSearchModel");
			this.getOwnerComponent().setModel(new JSONModel(), "approvalDetailModel");

			//this._fillWaveData(); //Commented till data from BE recieved

			// TODO: Format this code
			var oTable = this.getView().byId("confGuideTable");
			var oTemplate = new sap.ui.table.RowAction({
				items: [
					new sap.ui.table.RowActionItem({
						type: "Navigation",
						press: function (oEvent) {
							var oRow = oEvent.getParameter("row");
							var oData = oRow.getBindingContext("valueCaptureSearchModel").getObject();
							let aKeyValueData = oData.detail;
							delete oData.detail;
							this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/", oData);
							this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/keyValueData", aKeyValueData);
							this.getOwnerComponent().getRouter().navTo("ConfigGuide-edit", {								
								});
						}.bind(this),
						visible: true,
						icon: "sap-icon://slim-arrow-right"
					})
				]
			});

			oTable.setRowActionTemplate(oTemplate);
			oTable.setRowActionCount(1);

			this.getOwnerComponent().getRouter().getRoute("ConfiGuide-view").attachMatched(function (oMatchedEvent) {
				const oHistory = History.getInstance();
				const sPreviousHash = oHistory.getPreviousHash();

	 			var oArg = oMatchedEvent.getParameter("arguments");
	 			if (!oArg || !oArg["?query"]) {
	 				return
	 			}
				if (!sPreviousHash || !sPreviousHash.includes("ConfiGuide-view")) {
					//this.onClearFiltersPress();
				}

				if (sPreviousHash && sPreviousHash.includes("ConfigGuideSelection")) {
					this.onFilterBarFilterChange(oArg["?query"]);	
				}

				console.log(sPreviousHash);
			}.bind(this));
		},
		
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);
			this.byId("confGuideTable").removeSelectionInterval(0, 1000);
		},

		onProjectSelectionChange: function (oEvent) {
			var sPath = oEvent.getParameter("selectedItem").getBindingContext("valueCaptureSearchModel").getPath();
			var aDetail = this.getView().getModel("valueCaptureSearchModel").getObject(sPath).Detail;
			var aLegalList = [...new Set(aDetail.map((oDetail) => oDetail.Legal))];
			var aCocodeList = [...new Set(aDetail.map((oDetail) => oDetail.Cocode))];
			var aPlantList = [...new Set(aDetail.map((oDetail) => oDetail.Plant))];

			this.getView().getModel("valueCaptureSearchModel").setProperty("/legalList", aLegalList);
			this.getView().getModel("valueCaptureSearchModel").setProperty("/cocodeList", aCocodeList);
			this.getView().getModel("valueCaptureSearchModel").setProperty("/plantList", aPlantList);
		},
		_getProcessTable: function () {
			let that = this;
			return new Promise((resolve, reject) => {
				let oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/sap/ZCONFIG_ACCL2_SRV/", true);
				oModel.read("/zprorespSet", {
					success: function (oData) {
						let oProcessMap = {};
						for (let oProcessData of oData.results) {
							if (!oProcessMap[oProcessData.Proresp]) {
								oProcessMap[oProcessData.Proresp] = {
									key: oProcessData.Proresp,
									name: oProcessData.Proresp,
									desc: oProcessData.Description
								}
							}
						}
						let aDisplayData = [];
						for (let key of Object.keys(oProcessMap)) {
							aDisplayData.push(oProcessMap[key]);
						}
						that.getView().getModel("valueCaptureSearchModel").setProperty("/processTableList", aDisplayData);
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		onClearFiltersPress: function () {
			var oView = this.getView();
			var oProjectComboBox = oView.byId("waveIp");
			var oLegalComboBox = oView.byId("legalTblCmbIp");
			var oCocodeComboBox = oView.byId("cocodeTblCmbIp");
			var oGbIdComboBox = oView.byId("plantTblCmbIp");
			var oProcessTabComboBox = oView.byId("processTblCmbIp");
			var oSubProcessTabComboBox = oView.byId("subprocessTblCmbIp");

			// Reset ComboBox selections
			oProjectComboBox.setValue("");
			oLegalComboBox.setSelectedKey("");
			oCocodeComboBox.setSelectedKey("");
			oGbIdComboBox.setSelectedKey("");
			oProcessTabComboBox.setSelectedKey("");
			oSubProcessTabComboBox.setSelectedKey("");

			this.getView().getModel("valueCaptureSearchModel").setProperty("/wfTable", []);

			// MessageToast.show("Filters cleared successfully.");
		},

		_fillProjectData: function () {
			// this.oBusyDialog = new sap.m.BusyDialog({});
			// this.oBusyDialog.open();

			var oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/sap/ZCONFIG_ACCL2_SRV/", true);
			this.getView().setModel(oModel);
			this.getView().getModel().read("/zprojidSet", {
				success: function (oData) {
					let oProjectMap = oData.results.reduce((oProjectMap, oProjectRecord) => {
						oProjectMap[oProjectRecord.Projid] = oProjectMap[oProjectRecord.Projid] || [];
						oProjectMap[oProjectRecord.Projid].push(oProjectRecord);
						return oProjectMap;
					}, {});
					let aProjectList = Object.entries(oProjectMap).map(([sProjectId, aProjectDetail]) => {
						return {
							Projid: sProjectId,
							Description: aProjectDetail[0].Description,
							Detail: aProjectDetail.filter((value, index) => {
								const _value = JSON.stringify(value);
								return index === aProjectDetail.findIndex(obj => {
									return JSON.stringify(obj) === _value;
								});
							})
						}

					});

					this.getView().getModel("valueCaptureSearchModel").setProperty("/projectList", aProjectList);
				}.bind(this),
				error: function (oError) {
					reject(oError);
				}.bind(this)
			});
		},
		_getTableList: function (projectId, legal, cocode, plant, processtable, subprocess) {
			let aFilter = [];
			aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, projectId));
			aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, legal));
			aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, cocode));
			aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, plant));

			aFilter.push(new sap.ui.model.Filter("Proresp", sap.ui.model.FilterOperator.EQ, processtable));
			aFilter.push(new sap.ui.model.Filter("Subprocess", sap.ui.model.FilterOperator.EQ, subprocess));
			aFilter[1].oValue1 = decodeURIComponent(aFilter[1].oValue1);
			aFilter[4].oValue1 = decodeURIComponent(aFilter[4].oValue1.replace("%20-%20","_"));
			return new Promise((resolve, reject) => {
				var oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/RB4R/CARA_U_CRMT_SRV/", true);
				this.getView().setModel(oModel);
				this.getView().getModel().read("/zapprover_detailSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			})

		},
		onFilterBarFilterChange: function (obj) {
			var aProjectSelectedKey = obj.projectId;
			var aLegalSelectedKey = obj.legal;
			var aCocodeSelectedKey = obj.cocode;
			var aPlantSelectedKey = obj.plant;
			var aProcessTableSelectedKey = obj.processtable;
			var aSubProcessTableSelectedKey = obj.subprocess;

			if (!aProjectSelectedKey.length || !aLegalSelectedKey.length || !aCocodeSelectedKey.length || !aPlantSelectedKey.length) {

				return;
			}

			this._getTableList(aProjectSelectedKey, aLegalSelectedKey, aCocodeSelectedKey, aPlantSelectedKey,
				aProcessTableSelectedKey, aSubProcessTableSelectedKey).then((wfList) => {
				// Process and remove duplicated data
				let oDetailData = {};
				let oCombChecker = {};
				wfList = wfList.sort(function (oReqA, oReqB) {
					return oReqB.Workflowid.split("-")[3] > oReqA.Workflowid.split("-")[3];
				});
				let aProcessedData = wfList.reduce((aArray, oDetail) => {
					let sCombinationKey = oDetail.Projid + "-" + oDetail.Legal + "-" + oDetail.Cocode + "-" + oDetail.Plant + "-" +
						oDetail.Proresp + "-" + oDetail.Activity;
					let sRequestKey = oDetail.Projid + "-" + oDetail.Legal + "-" + oDetail.Cocode + "-" + oDetail.Plant +
						"-" +
						oDetail.Proresp + "-" + oDetail.Activity;

					oDetailData[sRequestKey] = oDetailData[sRequestKey] || [];
					oDetailData[sRequestKey].push(oDetail);

					if (!oCombChecker[sCombinationKey]) {
						aArray.push({
							...oDetail,
							detail: oDetailData[sRequestKey]
						})
					}

					oCombChecker[sCombinationKey] = true;

					return aArray;
				}, [])
				this.getView().getModel("valueCaptureSearchModel").setProperty("/wfTable", aProcessedData);
				this.tableSortFilter.setPopupTable(this, this.byId("confGuideTable"));

				// Filter for Show all "Centralized" and "Plant inputs not required" nodes 
				let oConstFilter1 = new Filter({
					path: "Action",
					operator: FilterOperator.Contains,
					value1: "Central Settings (Plant Independent Settings)"
				});
				let oConstFilter2 = new Filter({
					path: "Action",
					operator: FilterOperator.Contains,
					value1: "Localized Settings (Plant Input Not Required)"
				})
				let oActionFilter = new Filter({
					filters: [oConstFilter1, oConstFilter2],
					and: false 
				})

				// Show all "Plant input req" nodes only when the Workflow is final approved by PAC
				let oConstFilter3 = new Filter({
					path: "Action",
					operator: FilterOperator.Contains,
					value1: "Localized Settings (Plant Input Required)"
				});

				/*let oConstFilter4 = new Filter({
					path: "Wfstatus",
					operator: FilterOperator.Contains,
					value1: "COMPLETED" 
				})*/
				let oActionWfFilter = new Filter({
					filters: [oConstFilter3/*, oConstFilter4*/]/*,
					and: true */
				})

				var aSearchFilter = [];
				var aColumns = this.getView().byId("confGuideTable").getColumns();
				aColumns.forEach(function (oColumn) {
					if (oColumn.getFilterProperty()) {
						aSearchFilter.push(new Filter({
							path: oColumn.getFilterProperty(),
							operator: FilterOperator.Contains,
							value1: this.byId("searchField").getValue()
						}));
					}
				}, this);

				var oSearchFilter = new Filter({
					filters: aSearchFilter,
					and: false 
				});

				var oHeaderFilter = new Filter({
					filters: [oActionFilter, oActionWfFilter],
					and: false
				})

				this.tableSortFilter.addFilter("search", oSearchFilter);
				this.tableSortFilter.addFilter("header", oHeaderFilter);
			});

		},

		onTableItemPressed: function (oEvent){
			let oData = oEvent.getParameter("rowBindingContext").getObject();
			let aKeyValueData = oData.detail;
			delete oData.detail;
			this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/", oData);
			this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/keyValueData", aKeyValueData);
			this.getOwnerComponent().getRouter().navTo("ConfigGuide-edit", {								
				});
		},

		onSearch: function (oEvent) {
			var aSearchFilter = [];
			var aColumns = this.getView().byId("confGuideTable").getColumns();
			aColumns.forEach(function (oColumn) {
				if (oColumn.getFilterProperty()) {
					aSearchFilter.push(new Filter({
						path: oColumn.getFilterProperty(),
						operator: FilterOperator.Contains,
						value1: this.byId("searchField").getValue()
					}));
				}
			}, this);
			var oSearchFilter = new Filter({
				filters: aSearchFilter,
				and: false // Use OR
			});

			this.tableSortFilter.addFilter("search", oSearchFilter);
		},
		onExportExcelBtnPress: function (oEvent) {
			var aCols, oSettings, oSheet, oTable, aData;
			oTable = this.getView().byId('confGuideTable');
			aCols = this._getColumnConfig();
			aData = [];

			if (oTable.getSelectedIndices().length) {
				let aTableContext = oTable.getBinding('rows').getAllCurrentContexts();
				for (let sIndex in aTableContext) {
					if (oTable.getSelectedIndices().includes(parseInt(sIndex))) {
						aData.push(aTableContext[sIndex].getObject());
					}
				}
			} else {
				let aTableContext = oTable.getBinding('rows').getAllCurrentContexts();
				for (let sIndex in aTableContext) {
					aData.push(aTableContext[sIndex].getObject());
				}
			}


			const aRawExportData = this._buildExportData(aData); // Contain config and data
			const aExportData = aRawExportData.map(this._mapDataByColumnConfig.bind(this));
			const workbook = XLSX.utils.book_new();
			const worksheet = XLSX.utils.json_to_sheet(aExportData);
			worksheet["!rows"] = [];
			aRawExportData.forEach((row, i) => {
				const r = {};
				if (row.Level)(worksheet["!rows"][i + 1] = r).level = row.Level;
				if (row.Unit == "px")(worksheet["!rows"][i + 1] = r).hpx = row.Height || 0;
				if (row.Unit == "pt")(worksheet["!rows"][i + 1] = r).hpt = row.Height || 0;
				if (row.Hidden)(worksheet["!rows"][i + 1] = r).hidden = true;
			});

			XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
			XLSX.writeFile(workbook, `Configuration_Guide_Table_ ${new Date()}.xlsx`);

		},
		_buildExportData: function (aData) {
			return aData.reduce((aExportData, {
				detail
			}) => {
				detail[0].Level = 0; 
				aExportData.push(detail[0]);
				detail[0].Bcset = detail[0].BcsetNm ? "Yes" : "No";
				for (let iIndex = 1; iIndex < detail.length; iIndex++) {
					aExportData.push({
						ViewNm: detail[iIndex].ViewNm,
						FieldNm: detail[iIndex].FieldNm,
						Value: detail[iIndex].Value,
						Level: 1,
						Hidden: true
					})
				}
				return aExportData;
			}, [])
		},
		_mapDataByColumnConfig: function (oData) {
			let oRetData = {};
			let aColumnConfig = this._getColumnConfig();
			for (let oConfig of aColumnConfig) {
				for (let sProperty of oConfig.property) {
					oRetData[oConfig.label] = oData[sProperty];
				}
			}

			return oRetData;
		},
		_getColumnConfig: function () {
			var aCols = [];

			aCols.push({
				label: 'Project ID',
				property: ['Projid']
			});
			aCols.push({
				label: 'Legal Entity',
				property: ['Legal']
			});
			aCols.push({
				label: 'Company Code',
				property: ['Cocode']
			});
			aCols.push({
				label: 'Plant',
				property: ['Plant']
			});
			aCols.push({
				label: 'Process Table',
				property: ['Processtable']
			});
			aCols.push({
				label: 'Process Number',
				property: ['Processnum']
			});
			aCols.push({
				label: 'IMG Menu Path',
				property: ['ImgPath']
			});
			aCols.push({
				label: 'Team responsible',
				property: ['Teamresp']
			});
			aCols.push({
				label: 'Leading SAP System',
				property: ['Sapsystem']
			});
			aCols.push({
				label: 'How is Configuration to be done',
				property: ['Config']
			});
			aCols.push({
				label: 'Team Responsible',
				property: ['Teamresp']
			});
			aCols.push({
				label: 'Specify Rules/Instruction',
				property: ['Rules']
			});
			aCols.push({
				label: 'Comments',
				property: ['Comments']
			});
			aCols.push({
				label: 'Table/View',
				property: ['ViewNm']
			});
			aCols.push({
				label: 'Field',
				property: ['FieldNm']
			});
			aCols.push({
				label: 'Field Value',
				property: ['Value']
			});
			aCols.push({
				label: 'UD Responsible',
				property: ['Ud']
			});
			aCols.push({
				label: 'BD Responsible',
				property: ['Bd']
			});
			aCols.push({
				label: 'PAC Approver',
				property: ['Plc']
			});
			aCols.push({
				label: 'Workflow Status',
				property: ['Wfstatus']
			});
			aCols.push({
				label: 'Configuration Updated',
				property: ['ConfigUpd']
			});
			aCols.push({
				label: 'BC Set',
				property: ['Bcset']
			});
			aCols.push({
				label: 'BC SetName',
				property: ['BcsetNm']
			});

			return aCols;
		},

		_fillWaveData: function () {
			this.oBusyDialog = new sap.m.BusyDialog({});
			this.oBusyDialog.open();
			var oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/sap/ZCONFIG_ACCL2_SRV/", true);
			var waves;
			this.getView().setModel(oModel);
			this.getView().getModel().read("/zprojidSet", {
				success: function (oData) {
					waves = this._uqWaves2(oData.results);
					this.getView().getModel("valueCaptureSearchModel").setProperty("/waveList", waves);
					this.oBusyDialog.close();
					this._steerSelection();
				}.bind(this),
				error: function (oError) {
					console.log("Error getting Wave List data");
					this.oBusyDialog.close();
				}.bind(this)
			});
		},
		onWaveValueHelpRequest: function (oEvent) {
			var sInputValue = oEvent.getSource().getValue(),
				oView = this.getView(),
				that = this;
			if (!this._wValueHelpDialog) {
				this._wValueHelpDialog = Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.WaveValueHelpDialog",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					return oDialog;
				});
			}
			this._wValueHelpDialog.then(function (oDialog) {
				that.selectedValue = undefined;
				oDialog.open();
			});
		},
		_fillFurtherData2: function (temData) {
			var viewModel = this.getView().getModel("valueCaptureSearchModel"),
				sPath = temData.getBindingContext("valueCaptureSearchModel").getPath(),
				oObj = viewModel.getObject(sPath),
				ccSels = viewModel.getData().ccSelections,
				prjId = temData.getTitle().split(" - ")[0],
				legEntts = this._uqLegEntts(ccSels, prjId);
			viewModel.setProperty("/legEntList", legEntts);
			this.getView().byId("idLeBox").setVisible(true);
			this.getView().byId("idCoCodeBox").setVisible(true);

			this._clearAllFilerExceptProjId();
		},
		_clearAllFilerExceptProjId: function () {
			this.byId("legalTblCmbIp").clearSelection();
			this.byId("cocodeTblCmbIp").clearSelection();
			this.byId("plantTblCmbIp").clearSelection();
			this.byId("processTblCmbIp").clearSelection();
			this.byId("subprocessTblCmbIp").clearSelection();

		},
		_steerSelection: function () {
			var sUrl = "/sap/opu/odata/sap/ZCONFIG_ACCL2_SRV/",
				oModel = new sap.ui.model.odata.ODataModel(sUrl, true);
			this.getView().setModel(oModel);
			this.oBusyDialog = new sap.m.BusyDialog({});
			this.oBusyDialog.open();
			this.getView().getModel().read("/zreportSet", {
				success: function (oData) {
					this.oBusyDialog.close();
					this.getView().getModel("valueCaptureSearchModel").setProperty("/ccSelections", oData.results);
				}.bind(this),
				error: function (oError) {
					console.log("Error getting CC-Selections");
					this.oBusyDialog.close();
				}.bind(this)
			});
		},
		_settleSelction: function (res) {
			var waves = this._uqWaves2(res);
			this.getView().getModel("valueCaptureSearchModel").setProperty("/waveList", waves);
		},
		_uqLegEntts: function (res, projId) {
			var resArr = [];
			var data = res.filter(function (el) {
				return el.Projid === projId;
			});
			data.filter(function (item) {
				var i = resArr.findIndex(x => (x.Legal == item.Legal));
				if (i <= -1) {
					resArr.push({
						Legal: item.Legal
					});
				}
				return null;
			});
			return resArr;
		},
		_uqComCodes: function (res, projId, leg) {
			var resArr = [];
			var data1 = res.filter(function (el) {
				return el.Projid === projId;
			});
			var data = data1.filter(function (el) {
				return el.Legal === leg;
			});
			data.filter(function (item) {
				var i = resArr.findIndex(x => (x.Cocode == item.Cocode));
				if (i <= -1) {
					resArr.push({
						Cocode: item.Cocode
					});
				}
				return null;
			});
			return resArr;
		},
		_uplntCodes: function (res, projId, leg, co) {
			var resArr = [];
			var data1 = res.filter(function (el) {
				return el.Projid === projId;
			});
			var data2 = data1.filter(function (el) {
				return el.Legal === leg;
			});
			var data = data2.filter(function (el) {
				return el.Cocode === co;
			});
			data.filter(function (item) {
				var i = resArr.findIndex(x => (x.Plant == item.Plant));
				if (i <= -1) {
					resArr.push({
						Plant: item.Plant
					});
				}
				return null;
			});
			return resArr;
		},
		_upPsTblCodes: function (res, projId, pl) {
			var resArr = [];
			var data1 = res.filter(function (el) {
				return el.Projid === projId;
			});
			var data = data1.filter(function (el) {
				return el.Plant === pl;
			});
			data.filter(function (item) {
				var bSplt = item.Bmsprocess.split("_"),
					pKey = bSplt[0],
					i = resArr.findIndex(x => (x.Proresp == pKey));
				if (i <= -1) {
					resArr.push({
						Proresp: pKey,
						Description: bSplt[1]
					});
				}
				return null;
			});
			return resArr;
		},
		_uqSubProcesses: function (res, projId, pl, proc) {
			var resArr = [];
			var data = res.filter(function (el) {
				return el.Projid === projId;
			}).filter(function (el) {
				return el.Bmsprocess.includes(proc);
			}).filter(function (el) {
				return el.Plant === pl;
			});
			data.filter(function (item) {
				var i = resArr.findIndex(x => (x.Subprocess == item.Subprocess));
				if (item.Subprocess && i <= -1) {
					resArr.push({
						Subprocess: item.Subprocess
					});
				}
				return null;
			});
			return resArr;
		},
		_uqWaves2: function (arr) {
			const keyField = 'Projid';
			const projs = [...new Map(arr.map(item => [item[keyField], item])).values()];
			return projs;
		},
		onWaveValueHelpClose: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			oEvent.getSource().getBinding("items").filter([]);
			if (!oSelectedItem) {
				return;
			}
			this.byId("waveIp").setValue(oSelectedItem.getTitle());
			this._fillFurtherData2(oSelectedItem);
		},
		onSelectionChange: function (oEvent) {
			this.getView().byId("idSubProcsBox").setVisible(true);
			var oSelectedItem = oEvent.getParameter("selectedItem"),
				viewModel = this.getView().getModel("valueCaptureSearchModel");
			var aSubProcess = oSelectedItem.getBindingContext("valueCaptureSearchModel").getObject().Subprocess,
				ccSels = viewModel.getData().ccSelections,
				prjId = this.byId("waveIp").getValue().split(" - ")[0],
				pl = this.byId("plantTblCmbIp").getSelectedKey(),
				subNames = this._uqSubProcesses(ccSels, prjId, pl, oSelectedItem.getKey());
			this.byId("subprocessTblCmbIp").clearSelection();
			this.getView().getModel("valueCaptureSearchModel").setProperty("/subProcessData", subNames);
		},
		onSelectionChangeLegal: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem"),
				viewModel = this.getView().getModel("valueCaptureSearchModel");
			var ccSels = viewModel.getData().ccSelections,
				prjId = this.byId("waveIp").getValue().split(" - ")[0],
				leg = oSelectedItem.getKey(),
				cmpCodes = this._uqComCodes(ccSels, prjId, leg),
				pl = oSelectedItem.getKey(),
				proNames = this._upPsTblCodes(ccSels, prjId, pl);

			this.byId("cocodeTblCmbIp").clearSelection();
			this.byId("plantTblCmbIp").clearSelection();
			this.byId("processTblCmbIp").clearSelection();
			this.byId("subprocessTblCmbIp").clearSelection();

			viewModel.setProperty("/cmpCodList", cmpCodes);
			viewModel.setProperty("/prsTblList", proNames);
		},
		onSelectionChangeCocode: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem"),
				viewModel = this.getView().getModel("valueCaptureSearchModel");
			var ccSels = viewModel.getData().ccSelections,
				prjId = this.byId("waveIp").getValue().split(" - ")[0],
				leg = this.byId("legalTblCmbIp").getSelectedKey(),
				co = oSelectedItem.getKey(),
				plantNms = this._uplntCodes(ccSels, prjId, leg, co);
			this.byId("plantTblCmbIp").clearSelection();
			this.byId("processTblCmbIp").clearSelection();
			this.byId("subprocessTblCmbIp").clearSelection();
			viewModel.setProperty("/pntCodList", plantNms);
		},
		onSelectionChangePlant: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem"),
				viewModel = this.getView().getModel("valueCaptureSearchModel");
			var ccSels = viewModel.getData().ccSelections,
				prjId = this.byId("waveIp").getValue().split(" - ")[0],
				pl = oSelectedItem.getKey(),
				proNames = this._upPsTblCodes(ccSels, prjId, pl);
			this.byId("processTblCmbIp").clearSelection();
			this.byId("subprocessTblCmbIp").clearSelection();
			viewModel.setProperty("/prsTblList", proNames);
		},
		onNavBack: function () {
			this.getOwnerComponent().getRouter().navTo("ConfigGuide-selection", {});
		}
	});
});