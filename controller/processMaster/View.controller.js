sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	'sap/ui/comp/smartvariants/PersonalizableInfo',
	"sap/ui/core/Fragment",
	"sap/m/MessageToast",
	'sap/ui/export/Spreadsheet',
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MenuItem",
	"sap/m/MessageBox",
	"../modules/Base",
	"../modules/TableSortFilterPopup",
	"../modules/TableZoomManager",
], function (Controller, JSONModel, Filter, FilterOperator, PersonalizableInfo, Fragment, MessageToast,
	Spreadsheet, Dialog, Button, MenuItem, MessageBox, Base, TableSortFilterPopup, TableZoomManager) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.processMaster.View", {
		tableSortFilter: TableSortFilterPopup,
		customTableZoomManager: new TableZoomManager(),
		onInit: function () {
			Base.prototype.onInit.apply(this);
			this.getView().setModel(new JSONModel(), "displayModel");
			this.oFilterBar = this.getView().byId("filterbar");
			TableSortFilterPopup.setPopupTable(this, this.byId("businessTable"));

			this.scheduleJobFeching();
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.rowNavigationClickEvent();
			if (this.byId("businessTable").getSelectedIndices().length > 0){
				let iIndex = this.byId("businessTable").getSelectedIndices()[0];
				this.byId("businessTable").removeSelectionInterval(iIndex, iIndex); 
			}
			this.refreshModel();
			this.fetchJobInfo();

			// Must call after data is retrieved, may find other approach in future
			setTimeout(function (){
				this.byId("BmsComboBox").setSelectedKey('OE Processes (BBM)');
				this.byId("BmsComboBox").fireSelectionChange({});
				this.byId("idBtnFilter").firePress({});
			}.bind(this), 4000);
			
		},

		onRowSelectionChange: function (oEvent) {
			if (oEvent.getSource().getSelectedIndices().length > 0 ){
				var oSelectedItem = oEvent.getParameter("rowContext").getObject();
				this.getOwnerComponent().getModel("rowBusinessDetails").setProperty("/details", oSelectedItem);
				this.navTo("ProcessMaster", "edit");
			}
		},
		
		onExcelExportBtnPress: function (oEvent) {

			var aCols, oRowBinding, oSettings, oSheet, oTable;

			oTable = this.getView().byId('businessTable');;
			aCols = this._getColumnConfig();

			let aData = [];
			let aTableContext = oTable.getBinding('rows').getAllCurrentContexts();
			for (let sIndex in aTableContext) {
				aData.push(aTableContext[sIndex].getObject());
			}

			oSettings = {
				workbook: {
					columns: aCols,
					hierarchyLevel: 'Level'
				},
				dataSource: aData,
				fileName: "Business_Processes_Report_" + new Date(),
				worker: false
			};

			oSheet = new Spreadsheet(oSettings);
			oSheet.build().finally(function () {
				oSheet.destroy();
			});

		},
		//Event handler for scheduling Solman Update
		onSyncBtnPress: function (oEvent) {
			this.fetchJobInfo();
			if (!this.oProcessFrag) {
				this.oProcessFrag = sap.ui.xmlfragment("com.bosch.rbf0.cara.configcatalogue.view.fragment.SolmanFragment", this);
				this.getView().addDependent(this.oProcessFrag);
			}
			this.fillFragmentTable(oEvent);
			this.oProcessFrag.open();
		},

		onMenuAction: function (oEvent) {
			var oItem = oEvent.getParameter("item"),
				sItemPath = "";

			while (oItem instanceof MenuItem) {
				sItemPath = oItem.getText() + " > " + sItemPath;
				oItem = oItem.getParent();
			}

			sItemPath = sItemPath.substr(0, sItemPath.lastIndexOf(" > "));
			//JSON Convert to HTML Table-Start
			// Sample JSON data
			let jsonData = [{
				name: "Saurabh",
				age: "20",
				city: "Prayagraj"
			}, {
				name: "Vipin",
				age: 23,
				city: "Lucknow",
			}, {
				name: "Saksham",
				age: 21,
				city: "Noida"
			}];

			// Get the container element where the table will be inserted
			//let container = document.getElementById("container");

			// Create the table element
			let table = document.createElement("table");

			// Get the keys (column names) of the first object in the JSON data
			let cols = Object.keys(jsonData[0]);

			// Create the header element
			let thead = document.createElement("thead");
			let tr = document.createElement("tr");

			// Loop through the column names and create header cells
			cols.forEach((item) => {
				let th = document.createElement("th");
				th.innerText = item; // Set the column name as the text of the header cell
				tr.appendChild(th); // Append the header cell to the header row
			});
			thead.appendChild(tr); // Append the header row to the header
			table.append(tr) // Append the header to the table

			// Loop through the JSON data and create table rows
			jsonData.forEach((item) => {
				let tr = document.createElement("tr");

				// Get the values of the current object in the JSON data
				let vals = Object.values(item);

				// Loop through the values and create table cells
				vals.forEach((elem) => {
					let td = document.createElement("td");
					td.innerText = elem; // Set the value as the text of the table cell
					tr.appendChild(td); // Append the table cell to the table row
				});
				table.appendChild(tr); // Append the table row to the table
			});
			//container.appendChild(table) // Append the table to the container element
			//JSON Convert to HTML Table-End
			var msg = "Dear Config Validator Members, please find the Business Process Names below:-\n",
				chatToLink,
				aBpResults = this.getView().getModel("BusinessProcess").getData().results,
				bpRes = [];
			for (var i = 0; i < aBpResults.length; i++) {
				bpRes.push(aBpResults[i].E2edesc);
			}
			//msg = msg + "<p>" +	bpRes.push(aBpResults[i].E2edesc) + "</p>";
			var arr = bpRes.join(" <br> "),
				data = msg + arr + "<p><em>-CVA Team</em></p>";
			//MessageToast.show("Action triggered on item: " + sItemPath);
			//window.open("MSTeams:/l/chat/0/0?users=charles.jose@in.bosch.com&message=" + msg + table);
			//chatToLink = "MSTeams:/l/chat/0/0?users=" + "charles.jose@in.bosch.com" + "&message=" + data;
			chatToLink =
				"msteams://teams.microsoft.com/l/team/19%3a5RWxJXOHbu7keFvNm_pR3pFuhPK3iUDl5-c8kiqVmBM1%40thread.tacv2/conversations?groupId=029d1048-f529-406d-b545-4a4d746336e7&tenantId=0ae51e19-07c8-4e4b-bb6d-648ee58410f4" +
				"&message=" + data;
			window.location.href = chatToLink;
		},
		onZoomOut: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal - 10;
			} else if (zVal % 10 < 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 - 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onZoomIn: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal + 10;
			} else if (zVal % 10 >= 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 + 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onLiveZoom: function (oEvent) {
			var iCurVal = oEvent.getParameter("value");
			var iStableScaleVal = 100;
			var fNextScale = iCurVal / iStableScaleVal;
			// $(".sapUiTableCnt").css('transform', `scale(${fNextScale})`);
			this.customTableZoomManager.setTableZoomRatio(this.getView().byId('businessTable'), fNextScale);
		},

		onComboBoxChange: function (oEvent) {
			// sap.ui.getCore().byId("filterfrag").fireFilterChange(oEvent);
		},
		onComboBoxSelectionChange: function (oEvent) {
			// this.byId("filterbar").fireFilterChange(oEvent);
		},
		onSearch: function (oEvent) {
			// this.byId("filterbar").fireFilterChange(oEvent);
		},
		onFilter: function () {
			var aHeaderFilter = []
			if (this.byId("BmsComboBox").getSelectedKey()){
				aHeaderFilter.push(new Filter({
					filters: [this.byId("BmsComboBox").getSelectedKey()].map((sKey) => {
						return new Filter({
							path: "Bms",
							operator: FilterOperator.Contains,
							value1: sKey
						})
					}),
					and: false
				}))
			}
			if ( this.byId("BmsprocessComboBox").getSelectedKeys().length){
				aHeaderFilter.push(new Filter({
					filters: this.byId("BmsprocessComboBox").getSelectedKeys().map((sKey) => {
						return new Filter({
							path: "Bmsprocess",
							operator: FilterOperator.Contains,
							value1: sKey
						})
					}),
					and: false
				}))
			}
			
			
			// Search filter
			var aSearchFilter = [];
			var aExceptionProperty = ["Last_Changed_At", "Last_Changed_Time", "FirstImportAt", "FirstImportTime"];
			var aColumns = this.getView().byId("businessTable").getColumns();
			aColumns.forEach(function (oColumn) {
				if (oColumn.getFilterProperty() && !aExceptionProperty.includes(oColumn.getFilterProperty())) {
					aSearchFilter.push(new Filter({
						path: oColumn.getFilterProperty(),
						operator: FilterOperator.Contains,
						value1: this.byId("searchField").getValue()
					}));
				}
			}, this);

			// Sum up filter
			// var aTableFilter = [];
			var oSearchFilter = new Filter({
				filters: aSearchFilter,
				and: false // Use OR
			});
			// aTableFilter.push(oSearchFilter);
			var oHeaderFilter = new Filter({
				filters: aHeaderFilter,
				and: true
			});
			// aTableFilter.push(oHeaderFilter);

			// this.byId("businessTable").getBinding("rows").filter([new Filter({
			// 	filters: aTableFilter,
			// 	and: true
			// })]);

			this.tableSortFilter.addFilter("search", oSearchFilter);
			this.tableSortFilter.addFilter("header", oHeaderFilter);

			// Fragment logic
			/* Module filter */
			// TODO: Create new function for this
			if (this.oProcessFrag) {
				var aFragmFilter = [];
				var aBmsFragKey = sap.ui.getCore().byId("BmsComboBox").getSelectedKeys(),
					aProcessFragKey = sap.ui.getCore().byId("BmsprocessComboBox").getSelectedKeys();
				var aBmsFragFilter = aBmsFragKey.map(function (sSelectedKey) {
						return new Filter({
							path: "Template",
							operator: FilterOperator.Contains,
							value1: sSelectedKey
						});
					}),
					aProcessFragFilter = aProcessFragKey.map(function (sSelectedKey) {
						return new Filter({
							path: "Bmsprocess",
							operator: FilterOperator.Contains,
							value1: sSelectedKey
						});
					});
				var oBmsFragFilter = new Filter({
						filters: aBmsFragFilter,
						and: false // Use OR
					}),
					oProcessFragFilter = new Filter({
						filters: aProcessFragFilter,
						and: false // Use OR
					});
				/* Search filter */
				var aSearchFragFilter = [];
				var aColumnsFrag = sap.ui.getCore().byId("FragmentTable").getColumns();
				aColumnsFrag.forEach(function (oColumn) {
					if (oColumn.getFilterProperty()) {
						aSearchFragFilter.push(new Filter({
							path: oColumn.getFilterProperty(),
							operator: FilterOperator.Contains,
							value1: sap.ui.getCore().byId("searchField").getValue()
						}));
					}
				}, this);
				var oSearchFragFilter = new Filter({
					filters: aSearchFragFilter,
					and: false // Use OR
				});

				/* Sum up a filter*/
				if (aBmsFragFilter.length) {
					aFragmFilter.push(oBmsFragFilter);
				}
				aFragmFilter.push(oSearchFragFilter);

				if (aProcessFragFilter.length) {
					aFragmFilter.push(oProcessFragFilter);
				}
				aFragmFilter.push(oSearchFragFilter);
				sap.ui.getCore().byId("FragmentTable").getBinding("rows").filter([new Filter({
					filters: aFragmFilter,
					and: true
				})]);
			};

		},
		onFragmentConBtnPress: function () {
			this.setBusy(true);
			var solId = sap.ui.getCore().byId("idCbSoln").getSelectedKey(),
				brnId = sap.ui.getCore().byId("idCbBran").getSelectedKey(),
				scpId = sap.ui.getCore().byId("idCbScpe").getSelectedKey(),
				sitId = sap.ui.getCore().byId("idCbSite").getSelectedKey(),
				tbl = sap.ui.getCore().byId("idPrcTbl").getSelectedKey(),
				tmp = sap.ui.getCore().byId("idPrcTmp").getSelectedKey(),
				typ = sap.ui.getCore().byId("idPrcTyp").getSelectedKey();
			if(solId && brnId && scpId){
				this.getService().getModelData(solId, brnId, scpId, sitId, tbl, tmp, typ).then(
					function (aData) {
						sap.m.MessageBox.success(`Job: ${aData[0].JobName} is started at SolMan...`, {
							onClose: this.onFragmentCloseBtnPress.bind(this)
						});
					}.bind(this),
					function (oError) {
						sap.m.MessageBox.error("Unable to Sync."), {
							onClose: this.onFragmentCloseBtnPress.bind(this)
						};
					}.bind(this)
				);
			}
			else{
				sap.m.MessageBox.alert("Mandatory fields required!");
			}
			this.setBusy(false);
		},
		onFragmentCloseBtnPress: function (oEvent) {
			var idArr = ["idCbSoln", "idCbBran", "idCbScpe", "idCbSite", "idPrcTbl", "idPrcTmp", "idPrcTyp"];
			for (const a of idArr) {
				 sap.ui.getCore().byId(a).setSelectedKey("");
			 }
			this.oProcessFrag.close();
			// Trigger get job to get latest changes
			this.fetchJobInfo();
		},

		onFilterBarClear: function (oEvent) {
			this.byId("BmsComboBox").clearSelection();
			this.byId("BmsprocessComboBox").setSelectedKeys([]);

			// Fire filter bar selection change for updating filter
			this.byId("filterbar").fireFilterChange();
		},

		refreshModel: function (){
			this.getModel("displayModel").setProperty("/countPendingChange", 0);
			this.getOwnerComponent().getModel("BusinessProcessMaster").resetChanges();
		},

		scheduleJobFeching: function (){
			setInterval(this.fetchJobInfo.bind(this), 30000);
		},

		fetchJobInfo :function (){
			let that = this;
			return that.getService().getLastestJobInfo().then(function (aData){
				if (aData.length > 0){
					that.getModel("displayModel").setProperty("/jobInfo", aData[0]);
				} else {
					that.getModel("displayModel").setProperty("/jobInfo", null);

				}
			}, function(){
				that.getModel("displayModel").setProperty("/jobInfo", null);
			});
		},

		rowNavigationClickEvent: function () {
			var editRow = new JSONModel();
			this.getOwnerComponent().setModel(editRow, "rowBusinessDetails");
			// this.getOwnerComponent().getRouter().getRoute("worklist").attachPatternMatched(this._onObjectMatched, this);
			var fnPress = this.handleActionPress.bind(this);
			this.modes = [{
				key: "Navigation",
				text: "Navigation",
				handler: function () {
					var oTemplate = new sap.ui.table.RowAction({
						items: [
							new sap.ui.table.RowActionItem({
								type: "Navigation",
								press: fnPress,
								visible: "{Available}",
								icon: "sap-icon://slim-arrow-right"
							})
						]
					});
					return [1, oTemplate];
				}
			}];
			this.getView().setModel(new JSONModel({
				items: this.modes
			}), "modes");
			this.switchState("Navigation");
		},
		switchState: function (sKey) {
			var oTable = this.getView().byId("businessTable");
			var iCount = 0;
			var oTemplate = oTable.getRowActionTemplate();
			if (oTemplate) {
				oTemplate.destroy();
				oTemplate = null;
			}

			for (var i = 0; i < this.modes.length; i++) {
				if (sKey == this.modes[i].key) {
					var aRes = this.modes[i].handler();
					iCount = aRes[0];
					oTemplate = aRes[1];
					break;
				}
			}

			oTable.setRowActionTemplate(oTemplate);
			oTable.setRowActionCount(iCount);
		},
		handleActionPress: function (oEvent) {
			let oRow = oEvent.getParameter("row");
			let oSelectedItem= oRow.getBindingContext("BusinessProcessMaster").getObject()
			this.getOwnerComponent().getModel("rowBusinessDetails").setProperty("/details", oSelectedItem);
			this.navTo("ProcessMaster", "edit");
		},

	
		fillFragmentTable: function (oEvent) {
			var oJsonModel = new sap.ui.model.json.JSONModel();
			this.oProcessFrag.setModel(oJsonModel, "BusinessFrag");
			/*this.getService().getAllBussinessProcessBmsProcessTable().then(
				function (aData) {
					this.oProcessFrag.getModel("BusinessFrag").setProperty("/results", aData);
					TableSortFilterPopup.setPopupTable(this, sap.ui.getCore().byId("FragmentTable"));
				}.bind(this),
				function (oError) {}.bind(this)
			);*/
			this.getService().getAllBussinessProcessSolutions().then(
				function (aData) {
					this.oProcessFrag.getModel("BusinessFrag").setProperty("/SolnList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
			this.getService().getAllProcTypData().then(
				function (aData) {
					this.oProcessFrag.getModel("BusinessFrag").setProperty("/TypeList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		_getColumnConfig: function () {
			var aCols = [];

			aCols.push({
				label: 'Type of Process',
				property: ['Processtype']

			});
			aCols.push({
				label: 'Rollout Program',
				property: ['Bms']

			});
			aCols.push({
				label: 'Process Table',
				property: ['Bmsprocess']

			});
			aCols.push({
				label: 'Scenario',
				property: ['Scenario']
			});
			aCols.push({
				label: 'Process Name',
				property: ['E2edesc']

			});
			aCols.push({
				label: 'Process Variant Name',
				property: ['Variant']
			});

			aCols.push({
				label: 'Solman Id',
				property: ['Solmanid']
			});

			aCols.push({
				label: 'Archived',
				property: ['Archived']
			});

			aCols.push({
				label: 'Confirmed & Released',
				property: ['ConfirmedReleased']
			});

			aCols.push({
				label: 'Process Discovery',
				property: ['ProcessDiscovery']
			});

			aCols.push({
				label: 'First Import Date',
				property: ['FirstImportAt']
			});

			aCols.push({
				label: 'First Import Time',
				property: ['FirstImportTime']
			});
			return aCols;
		},
		onBmsChage: function(oEvent){
			this.byId("BmsprocessComboBox").setEnabled(true);
		},
		
		
 		trimBms: function(bms){ 
			// If bms is passed default value will not work, bms will be null
			// Formatter error prevent the rendering of table
			bms = bms || "";
 			return bms.split('_')[0];
 		},
 		detBms: function(bms){
			bms = bms || "";
 			return bms.split('_')[1];
 		},

		onSwitchChange: function (oEvent){
			let sPath =  oEvent.getSource().getParent().getBindingContext("BusinessProcessMaster").getPath();
			if (oEvent.getParameter("state")){
				this.getOwnerComponent().getModel("BusinessProcessMaster").setProperty(sPath + "/ConfirmedReleased", "X");
			} else {
				this.getOwnerComponent().getModel("BusinessProcessMaster").setProperty(sPath + "/ConfirmedReleased", "");
			}
		
			let iCountPendingChange = Object.keys(this.getOwnerComponent().getModel("BusinessProcessMaster").getPendingChanges()).length;
			this.getModel("displayModel").setProperty("/countPendingChange", iCountPendingChange);
		
		},
		onSave: function (){
			this.getOwnerComponent().getModel("BusinessProcessMaster").submitChanges({
				success:function(oData){
					let sErrorMessage = null;
					for (let oBatchRes of oData.__batchResponses){
						if (oBatchRes?.response?.statusCode && !["200", "204"].includes(oBatchRes?.response?.statusCode)){
							sErrorMessage =  JSON.parse(oBatchRes?.response?.body)?.error?.message?.value;					}
					}


					if (!sErrorMessage){
						MessageBox.success("Release processes success");
					} else {
						MessageBox.error(sErrorMessage);
					}

					this.refreshModel();
				}.bind(this),
				error: function (oError){
					MessageBox.error(oError.message);
				}
			})
		},
		onCancel: function (){
			this.refreshModel();
		},
		onChangeSolution: function(oEvent){
			 var oComboBox = oEvent.getSource(),
				 sKey = oComboBox.getSelectedKey(),
				 sVal = oComboBox.getValue();
			 
			 this._solutionToggle(sKey, sVal);
			 if(sKey && sVal){
				this.getService().getBranchData(sKey).then(
					function (aData) {
						this.oProcessFrag.getModel("BusinessFrag").setProperty("/BranList", aData);
					}.bind(this),
					function (oError) {}.bind(this)
				);
				this.getService().getScopeData(sKey).then(
					function (aData) {
						this.oProcessFrag.getModel("BusinessFrag").setProperty("/ScopList", aData);
					}.bind(this),
					function (oError) {}.bind(this)
				);
				this.getService().getSiteData(sKey).then(
					function (aData) {
						this.oProcessFrag.getModel("BusinessFrag").setProperty("/SiteList", aData);
					}.bind(this),
					function (oError) {}.bind(this)
				);
			 }
		 },
		//Enable Branch,scope and site fields
		 _solutionToggle: function(key, val){
			 const arr = ["idCbBran", "idCbScpe", "idCbSite"];
			 var flag = (key && val) ? true : false;
			 for (const a of arr) {
				 sap.ui.getCore().byId(a).setEnabled(flag)
			 }
		 }
	});

});